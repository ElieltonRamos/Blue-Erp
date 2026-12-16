import { ConflictException, BadRequestException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  OnlineOrderStatus,
  OnlinePaymentType,
  OrderStatus,
  OrderType,
  ProductionStatus,
  ProductType,
} from 'generated/prisma/client';
import { PrismaService } from 'src/common/database/prisma.service';
import { resolveLogicalDateTime } from 'src/common/utils/date-utils';
import { OrderEntity, OrderItemOptionEntity } from './entities/order.entity';
import {
  canAdvanceOnlineStatus,
  isOnlineOrder,
  NOT_AN_ONLINE_ORDER,
  ONLINE_LOCATION_ID,
  ONLINE_STATUS_TRANSITION_INVALID,
} from './order-online.constants';
import { OnlinePrintItem, OrderPrintService } from './order-print.service';
import { OrderProductionService } from './order-production.service';
import { OrderStockService } from './order-stock.service';
import { mapOrderToEntity, ORDER_INCLUDE_BASIC, ORDER_INCLUDE_ITEMS_FULL } from './order.mapper';

const ONLINE_OPERATOR = 'online';
const ONLINE_STATUS_CHANGED_BY_OTHER = 'O andamento do pedido foi alterado por outra pessoa. Atualize e tente novamente';
const ACTIVE_PRODUCTION_STATUSES: ProductionStatus[] = [
  ProductionStatus.PENDING,
  ProductionStatus.IN_PROGRESS,
  ProductionStatus.COMPLETED,
];

export interface CreateOnlineOrderItemInput {
  productId: number;
  code: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  observation: string | null;
  selectedOptions: OrderItemOptionEntity[] | null;
}

export interface CreateOnlineOrderInput {
  type: Extract<OrderType, 'DELIVERY' | 'PICKUP'>;
  customerName: string;
  customerPhone: string;
  address: string | null;
  paymentMethod: OnlinePaymentType;
  paymentLabel: string;
  changeFor: number | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: CreateOnlineOrderItemInput[];
}

@Injectable()
export class OrderOnlineService {
  private readonly logger = new Logger(OrderOnlineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly productionService: OrderProductionService,
    private readonly stockService: OrderStockService,
    private readonly printService: OrderPrintService,
  ) {}

  private rethrow(error: unknown, context: string): never {
    if (!(error instanceof HttpException)) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`${context}: ${reason}`);
    }
    throw error;
  }

  /**
   * Grava o pedido que chegou do cardápio online. Os dados já vêm validados e
   * calculados pelo módulo online-menu. Sem produção e sem impressão: isso só
   * acontece no aceite (advance).
   */
  async createFromOnline(input: CreateOnlineOrderInput): Promise<OrderEntity> {
    const start = Date.now();
    const context = `[Pedido novo] operador=${ONLINE_OPERATOR} | falha ao receber pedido`;

    try {
      const productIds = [...new Set(input.items.map((item) => item.productId))];
      const products = await this.prisma.client.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, productType: true },
      });

      const productTypeById = new Map(products.map((product) => [product.id, product.productType]));
      const missingIds = productIds.filter((productId) => !productTypeById.has(productId));

      if (missingIds.length > 0) {
        this.logger.warn(`[Pedido novo] operador=${ONLINE_OPERATOR} | produtos não encontrados: ${missingIds.join(', ')}`);
        throw new BadRequestException(`Produtos não encontrados: ${missingIds.join(', ')}`);
      }

      const order = await this.prisma.client.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            type: input.type,
            locationId: ONLINE_LOCATION_ID,
            customerName: input.customerName,
            address: input.address,
            status: OrderStatus.OPEN,
            total: input.total,
            createdAt: resolveLogicalDateTime(),
            publicToken: randomUUID(),
            onlineStatus: OnlineOrderStatus.RECEIVED,
            customerPhone: input.customerPhone,
            paymentMethod: input.paymentMethod,
            paymentLabel: input.paymentLabel,
            changeFor: input.changeFor,
            subtotal: input.subtotal,
            deliveryFee: input.deliveryFee,
            items: {
              create: input.items.map((item) => ({
                productId: item.productId,
                code: item.code,
                name: item.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                total: item.total,
                observation: item.observation,
                selectedOptions: item.selectedOptions?.map((option) => ({
                  optionId: option.optionId,
                  materialId: option.materialId,
                  name: option.name,
                  quantity: option.quantity,
                  price: option.price,
                })),
              })),
            },
          },
          include: ORDER_INCLUDE_BASIC,
        });

        for (const item of input.items) {
          if (productTypeById.get(item.productId) === ProductType.RESALE) {
            await this.stockService.decrement(tx, item.productId, item.quantity);
          }
        }

        return created;
      });

      this.logger.log(
        `[Pedido ${order.id}] operador=${ONLINE_OPERATOR} | recebido com ${order.items.length} item(ns) | ${Date.now() - start}ms`,
      );

      return mapOrderToEntity(order);
    } catch (error) {
      this.rethrow(error, context);
    }
  }

  /**
   * Avança o andamento do pedido online. RECEIVED -> PREPARING é o aceite:
   * grava quem aceitou, cria a produção dos itens que ainda não têm produção
   * ativa e imprime esses itens (mais os de revenda com local) depois do commit.
   */
  async advance(id: number, status: OnlineOrderStatus, operatorId: number): Promise<OrderEntity> {
    const start = Date.now();
    const tag = `Pedido ${id}`;

    try {
      const order = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_ITEMS_FULL });

      if (!order) {
        this.logger.warn(`[${tag}] operador=${operatorId} | pedido não encontrado`);
        throw new NotFoundException(`Pedido ${id} não encontrado`);
      }

      if (!isOnlineOrder(order)) {
        this.logger.warn(`[${tag}] operador=${operatorId} | avanço negado: pedido não é online`);
        throw new BadRequestException(NOT_AN_ONLINE_ORDER);
      }

      const from = order.onlineStatus;

      if (!canAdvanceOnlineStatus(from, status, order.type)) {
        this.logger.warn(`[${tag}] operador=${operatorId} | transição inválida: ${from} -> ${status}`);
        throw new BadRequestException(ONLINE_STATUS_TRANSITION_INVALID);
      }

      const isAccepting = from === OnlineOrderStatus.RECEIVED && status === OnlineOrderStatus.PREPARING;

      const itemsToProduce = isAccepting
        ? order.items.filter(
            (item) =>
              this.productionService.isProduced(item.product.productType) &&
              !item.productions.some((production) => ACTIVE_PRODUCTION_STATUSES.includes(production.status)),
          )
        : [];

      await this.prisma.client.$transaction(async (tx) => {
        const updated = await tx.order.updateMany({
          where: { id, onlineStatus: from },
          data: {
            onlineStatus: status,
            ...(isAccepting && { acceptedAt: resolveLogicalDateTime(), acceptedByOperatorId: operatorId }),
          },
        });

        if (updated.count === 0) {
          this.logger.warn(`[${tag}] operador=${operatorId} | andamento alterado por outra pessoa antes de ${from} -> ${status}`);
          throw new ConflictException(ONLINE_STATUS_CHANGED_BY_OTHER);
        }

        for (const item of itemsToProduce) {
          await this.productionService.create(tx, {
            orderItemId: item.id,
            productionLocation: item.product.productionLocation,
            quantityRequested: item.quantity,
            observation: item.observation,
            pendingAt: resolveLogicalDateTime(),
          });
        }
      });

      const updatedOrder = await this.prisma.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE_BASIC });
      const entity = mapOrderToEntity(updatedOrder!);

      if (isAccepting) {
        await this.printAccepted(order, itemsToProduce, entity, operatorId);
      }

      this.logger.log(
        `[${tag}] operador=${operatorId} | status online: ${from} -> ${status}` +
          `${isAccepting ? ` | ${itemsToProduce.length} produção(ões) criada(s)` : ''} | ${Date.now() - start}ms`,
      );

      return entity;
    } catch (error) {
      this.rethrow(error, `[${tag}] operador=${operatorId} | falha ao avançar status online`);
    }
  }

  private async printAccepted(
    order: {
      id: number;
      table: string | null;
      customerName: string | null;
      items: {
        id: number;
        name: string;
        quantity: unknown;
        observation: string | null;
        product: { productType: ProductType; productionLocation: string | null };
      }[];
    },
    producedItems: { id: number }[],
    entity: OrderEntity,
    operatorId: number,
  ): Promise<void> {
    const producedIds = new Set(producedItems.map((item) => item.id));
    const operator = await this.prisma.client.user.findUnique({ where: { id: operatorId }, select: { username: true } });

    const printItems: OnlinePrintItem[] = order.items
      .filter((item) => producedIds.has(item.id) || item.product.productType === ProductType.RESALE)
      .map((item) => ({
        name: item.name,
        quantity: Number(item.quantity),
        observation: item.observation,
        selectedOptions: entity.items.find((entityItem) => entityItem.id === item.id)?.selectedOptions ?? null,
        productionLocation: item.product.productionLocation,
        isProduced: producedIds.has(item.id),
      }));

    const jobs = this.printService.buildOnlineAcceptJobs(
      { orderId: order.id, table: order.table, customerName: order.customerName, operatorName: operator?.username },
      printItems,
    );

    this.printService.dispatchAsync(order.id, jobs);
  }
}
