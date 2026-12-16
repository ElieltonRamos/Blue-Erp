import { BadRequestException, ConflictException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { OnlinePaymentType as PrismaOnlinePaymentType } from 'generated/prisma/enums';
import { PrismaService } from 'src/common/database/prisma.service';
import { mapOrderToEntity, ORDER_INCLUDE_BASIC } from 'src/orders/order.mapper';
import { OrderOnlineService } from 'src/orders/order-online.service';
import { OnlinePaymentType } from '../company/dto/online-payment-method.dto';
import { CreatePublicOrderAddressDto, CreatePublicOrderDto, PublicFulfillmentType } from './dto/create-public-order.dto';
import { PublicOrderDto } from './dto/public-order.dto';
import { PUBLIC_ACTOR, PublicCompany } from './online-menu.constants';
import { OnlineOrderPricingService } from './online-order-pricing.service';
import { OnlineStoreService } from './online-store.service';
import {
  buildOrderConflictBody,
  CHANGE_FOR_BELOW_TOTAL,
  CHANGE_FOR_ONLY_CASH,
  MIN_ORDER_NOT_MET,
  ORDER_CONFLICT_CODE,
  ORDER_NOT_FOUND,
  ORDERS_PAUSED_MESSAGE,
  PAYMENT_NOT_ACCEPTED,
  PUBLIC_ORDER_TOKEN_PATTERN,
  STORE_CLOSED_MESSAGE,
  TOTAL_CHANGED_MESSAGE,
} from './online-orders.constants';

interface AcceptedPaymentMethod {
  type: OnlinePaymentType;
  label: string;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toCents(value: number): number {
  return Math.round(value * 100);
}

/**
 * Formas de pagamento aceitas, lidas do JSON da empresa. O campo é Json no banco, então o
 * formato é validado na leitura: só entram objetos com type conhecido e label preenchido.
 */
function parseAcceptedPaymentMethods(value: unknown): AcceptedPaymentMethod[] {
  if (!Array.isArray(value)) return [];

  const knownTypes: string[] = Object.values(OnlinePaymentType);

  return value.flatMap((entry): AcceptedPaymentMethod[] => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return [];

    const { type, label } = entry as Record<string, unknown>;

    if (typeof type !== 'string' || !knownTypes.includes(type)) return [];
    if (typeof label !== 'string' || label.trim() === '') return [];

    return [{ type: type as OnlinePaymentType, label: label.trim() }];
  });
}

@Injectable()
export class OnlineOrdersService {
  private readonly logger = new Logger(OnlineOrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly store: OnlineStoreService,
    private readonly pricing: OnlineOrderPricingService,
    private readonly orderOnline: OrderOnlineService,
  ) {}

  private rethrow(error: unknown, context: string): never {
    if (!(error instanceof HttpException)) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`${context}: ${reason}`);
    }
    throw error;
  }

  private badRequest(message: string, details?: string): BadRequestException {
    this.logger.warn(`${message} (actor=${PUBLIC_ACTOR}${details ? `, ${details}` : ''})`);
    return new BadRequestException(message);
  }

  // Endereço em texto único: "Rua, número - bairro (complemento)"
  private buildAddress(address: CreatePublicOrderAddressDto): string {
    const complement = address.complement?.trim();

    return `${address.street}, ${address.number} - ${address.neighborhood}${complement ? ` (${complement})` : ''}`;
  }

  private assertStoreOpen(company: PublicCompany, now: Date): void {
    const status = this.store.getStatus(company, now);

    if (status === 'open') return;

    if (status === 'paused') {
      this.logger.warn(`Pedido recusado: pedidos pausados (actor=${PUBLIC_ACTOR})`);
      throw new ConflictException(buildOrderConflictBody(ORDER_CONFLICT_CODE.ORDERS_PAUSED, ORDERS_PAUSED_MESSAGE));
    }

    this.logger.warn(`Pedido recusado: loja fechada (actor=${PUBLIC_ACTOR})`);
    throw new ConflictException(buildOrderConflictBody(ORDER_CONFLICT_CODE.STORE_CLOSED, STORE_CLOSED_MESSAGE));
  }

  /**
   * Recebe o pedido do cardápio público. Os preços e os totais são sempre calculados aqui;
   * do cliente só vêm ids, quantidades e o total que ele viu (expectedTotal).
   * Ordem: loja aberta, itens (400/409), pedido mínimo, pagamento e troco, total esperado.
   */
  async create(dto: CreatePublicOrderDto): Promise<PublicOrderDto> {
    try {
      const now = new Date();
      const company = await this.store.findPublicCompany();

      this.assertStoreOpen(company, now);

      const { items, subtotal } = await this.pricing.priceItems(company, dto.items, now);

      const isDelivery = dto.fulfillment === PublicFulfillmentType.DELIVERY;
      const deliveryFee = isDelivery ? company.deliveryFee.toNumber() : 0;
      const total = round2(subtotal + deliveryFee);

      // Pedido mínimo vale só para entrega e é comparado ao subtotal (sem a taxa)
      const minOrderValue = company.minOrderValue.toNumber();

      if (isDelivery && minOrderValue > 0 && subtotal < minOrderValue) {
        throw this.badRequest(MIN_ORDER_NOT_MET(minOrderValue, round2(minOrderValue - subtotal)), `subtotal=${subtotal}`);
      }

      const paymentMethod = parseAcceptedPaymentMethods(company.onlinePaymentMethods).find(
        (method) => method.type === dto.payment.type,
      );

      if (!paymentMethod) {
        throw this.badRequest(PAYMENT_NOT_ACCEPTED, `tipo=${dto.payment.type}`);
      }

      const isCash = dto.payment.type === OnlinePaymentType.CASH;
      const changeFor = dto.payment.changeFor ?? null;

      if (changeFor !== null && !isCash) {
        throw this.badRequest(CHANGE_FOR_ONLY_CASH, `tipo=${dto.payment.type}`);
      }

      if (changeFor !== null && toCents(changeFor) < toCents(total)) {
        throw this.badRequest(CHANGE_FOR_BELOW_TOTAL, `total=${total}`);
      }

      if (toCents(dto.expectedTotal) !== toCents(total)) {
        this.logger.warn(
          `Pedido recusado: total divergente (actor=${PUBLIC_ACTOR}, esperado=${dto.expectedTotal}, calculado=${total})`,
        );
        throw new ConflictException(buildOrderConflictBody(ORDER_CONFLICT_CODE.TOTAL_CHANGED, TOTAL_CHANGED_MESSAGE, { total }));
      }

      const entity = await this.orderOnline.createFromOnline({
        type: isDelivery ? 'DELIVERY' : 'PICKUP',
        customerName: dto.customer.name,
        customerPhone: dto.customer.phone,
        // Na entrega o endereço é obrigatório pelo DTO; na retirada é ignorado
        address: isDelivery ? this.buildAddress(dto.address!) : null,
        paymentMethod: dto.payment.type.toUpperCase() as PrismaOnlinePaymentType,
        paymentLabel: paymentMethod.label,
        changeFor,
        subtotal,
        deliveryFee,
        total,
        items,
      });

      return new PublicOrderDto(entity);
    } catch (error) {
      this.rethrow(error, `Falha ao receber pedido online (actor=${PUBLIC_ACTOR})`);
    }
  }

  /**
   * Consulta pelo token público. Token fora do padrão e token inexistente têm a mesma
   * resposta (404), para a rota não revelar o formato nem confirmar tentativas.
   */
  async findByToken(token: string): Promise<PublicOrderDto> {
    const order = PUBLIC_ORDER_TOKEN_PATTERN.test(token)
      ? await this.prisma.client.order.findUnique({ where: { publicToken: token }, include: ORDER_INCLUDE_BASIC })
      : null;

    if (!order) {
      this.logger.warn(`Pedido não encontrado pelo token (actor=${PUBLIC_ACTOR})`);
      throw new NotFoundException(ORDER_NOT_FOUND);
    }

    return new PublicOrderDto(mapOrderToEntity(order));
  }
}
