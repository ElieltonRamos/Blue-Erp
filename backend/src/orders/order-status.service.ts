import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from 'src/common/database/prisma.service';
import { OnlineOrderStatus, OrderStatus, ProductType } from 'generated/prisma/client';
import { OrderEntity } from './entities/order.entity';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { OrderProductionService } from './order-production.service';
import { OrderStockService } from './order-stock.service';
import { OrderTableService } from './order-table.service';
import { mapOrderToEntity, ORDER_INCLUDE_BASIC, ORDER_INCLUDE_ITEMS_FULL } from './order.mapper';
import {
  isOnlineOrder,
  isOnlineOrderCancelable,
  ONLINE_CANCEL_REASON_REQUIRED,
  ONLINE_ORDER_NOT_CANCELABLE,
  ONLINE_REOPEN_STATUS,
} from './order-online.constants';

const ORDER_ALREADY_CANCELED = 'Pedido já está cancelado';
const ORDER_CHANGED_BY_OTHER = 'O pedido foi alterado por outra pessoa. Atualize e tente novamente';

@Injectable()
export class OrderStatusService {
  private readonly logger = new Logger(OrderStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly productionService: OrderProductionService,
    private readonly stockService: OrderStockService,
    private readonly tableService: OrderTableService,
  ) {}

  /**
   * Cancela o pedido e devolve o estoque da revenda pelas quantidades atuais dos
   * itens. Pedido online exige o motivo e grava onlineStatus e cancelReason.
   * Nos pedidos do ERP o motivo é ignorado.
   */
  async cancel(id: number, dto: CancelOrderDto, operatorId: number): Promise<OrderEntity> {
    const start = Date.now();
    const tag = `Pedido ${id}`;

    this.logger.log(`[${tag}] operador=${operatorId} | cancelando`);

    const order = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_ITEMS_FULL });

    if (!order) {
      throw new NotFoundException(`Pedido ${id} não encontrado`);
    }

    if (order.status === OrderStatus.PAID) {
      this.logger.warn(`[${tag}] operador=${operatorId} | bloqueado: pedido já pago`);
      throw new BadRequestException('Pedidos pagos não podem ser cancelados');
    }

    if (order.status === OrderStatus.CANCELED) {
      this.logger.warn(`[${tag}] operador=${operatorId} | bloqueado: pedido já cancelado`);
      throw new BadRequestException(ORDER_ALREADY_CANCELED);
    }

    const isOnline = isOnlineOrder(order);
    const reason = dto.reason?.trim() ?? '';

    if (isOnline) {
      if (!reason) {
        this.logger.warn(`[${tag}] operador=${operatorId} | bloqueado: pedido online sem motivo de cancelamento`);
        throw new BadRequestException(ONLINE_CANCEL_REASON_REQUIRED);
      }

      if (!isOnlineOrderCancelable(order.onlineStatus)) {
        this.logger.warn(`[${tag}] operador=${operatorId} | bloqueado: pedido online em ${order.onlineStatus}`);
        throw new BadRequestException(ONLINE_ORDER_NOT_CANCELABLE);
      }
    }

    await this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, status: order.status },
        data: {
          status: OrderStatus.CANCELED,
          ...(isOnline && { onlineStatus: OnlineOrderStatus.CANCELED, cancelReason: reason }),
        },
      });

      if (updated.count === 0) {
        this.logger.warn(`[${tag}] operador=${operatorId} | pedido alterado por outra pessoa durante o cancelamento`);
        throw new ConflictException(ORDER_CHANGED_BY_OTHER);
      }

      for (const item of order.items) {
        if (item.product.productType === ProductType.RESALE) {
          await this.stockService.increment(tx, item.productId, item.quantity);
        }
      }

      await this.productionService.cancelAllByOrderItems(
        tx,
        order.items.map((i) => i.id),
      );

      const table = await this.tableService.findByOrderId(tx, id);
      if (table) {
        await this.tableService.release(tx, table.id);
      }
    });

    const canceledOrder = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_BASIC });

    this.logger.log(`[${tag}] operador=${operatorId} | cancelado${isOnline ? ' (online)' : ''} em ${Date.now() - start}ms`);

    return mapOrderToEntity(canceledOrder!);
  }

  /**
   * Reabre o pedido. Se ele estava cancelado, baixa o estoque da revenda de novo
   * (o cancelamento devolveu). Pedido online cancelado volta a RECEIVED, sem motivo
   * e sem aceite, e precisa ser aceito de novo para recriar as produções.
   */
  async reopen(id: number, operatorId: number): Promise<OrderEntity> {
    const start = Date.now();
    const tag = `Pedido ${id}`;

    this.logger.log(`[${tag}] operador=${operatorId} | reabrindo`);

    const order = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_ITEMS_FULL });

    if (!order) {
      throw new NotFoundException(`Pedido ${id} não encontrado`);
    }

    if (order.status === OrderStatus.OPEN) {
      throw new BadRequestException('Pedido já está aberto');
    }

    if (order.status === OrderStatus.PAID) {
      this.logger.warn(`[${tag}] operador=${operatorId} | bloqueado: pedido já pago`);
      throw new BadRequestException('Pedido pago não pode ser reaberto');
    }

    const wasCanceled = order.status === OrderStatus.CANCELED;
    const isOnline = isOnlineOrder(order);

    let tableRecord: { id: number; status: string } | null = null;

    if (order.table) {
      const tableNumber = this.tableService.parseTableNumber(order.table);

      if (tableNumber !== null) {
        tableRecord = await this.tableService.findTableRecord(this.prisma.client, order.table, order.locationId);

        if (tableRecord?.status === 'OCCUPIED') {
          this.logger.warn(`[${tag}] operador=${operatorId} | mesa ${tableNumber} já ocupada por outro cliente`);
          throw new BadRequestException(`Mesa ${tableNumber} já está ocupada por outro cliente`);
        }
      }
    }

    await this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, status: order.status },
        data: {
          status: OrderStatus.OPEN,
          finishedAt: null,
          closedByOperatorId: null,
          ...(wasCanceled &&
            isOnline && { onlineStatus: ONLINE_REOPEN_STATUS, cancelReason: null, acceptedAt: null, acceptedByOperatorId: null }),
        },
      });

      if (updated.count === 0) {
        this.logger.warn(`[${tag}] operador=${operatorId} | pedido alterado por outra pessoa durante a reabertura`);
        throw new ConflictException(ORDER_CHANGED_BY_OTHER);
      }

      if (wasCanceled) {
        for (const item of order.items) {
          if (item.product.productType === ProductType.RESALE) {
            await this.stockService.decrement(tx, item.productId, item.quantity);
          }
        }
      }

      if (tableRecord) {
        await this.tableService.occupy(tx, tableRecord.id, id, order.customerName);
      }
    });

    const updatedOrder = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_BASIC });

    this.logger.log(`[${tag}] operador=${operatorId} | reaberto${isOnline ? ' (online)' : ''} em ${Date.now() - start}ms`);

    return mapOrderToEntity(updatedOrder!);
  }
}
