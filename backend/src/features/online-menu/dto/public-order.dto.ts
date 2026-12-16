import { ApiProperty } from '@nestjs/swagger';
import { OrderEntity } from 'src/orders/entities/order.entity';
import { OnlinePaymentType } from '../../company/dto/online-payment-method.dto';
import { PublicFulfillmentType } from './create-public-order.dto';

export enum PublicOrderStatus {
  RECEIVED = 'received',
  PREPARING = 'preparing',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  READY_FOR_PICKUP = 'ready_for_pickup',
  COMPLETED = 'completed',
  CANCELED = 'canceled',
}

type OrderItemSource = OrderEntity['items'][number];

export class PublicOrderCustomerDto {
  @ApiProperty({ example: 'Maria Silva' })
  name: string;

  @ApiProperty({ description: 'Só dígitos, com DDD', example: '31999999999' })
  phone: string;

  constructor(order: OrderEntity) {
    this.name = order.customerName ?? '';
    this.phone = order.customerPhone ?? '';
  }
}

export class PublicOrderPaymentDto {
  @ApiProperty({ enum: OnlinePaymentType, example: OnlinePaymentType.CASH })
  type: OnlinePaymentType;

  @ApiProperty({ description: 'Nome da forma de pagamento no momento do pedido', example: 'Dinheiro' })
  label: string;

  @ApiProperty({ description: 'Troco para quanto. Só em dinheiro', example: 100, type: Number, nullable: true })
  changeFor: number | null;

  constructor(order: OrderEntity) {
    this.type = (order.paymentMethod ?? '').toLowerCase() as OnlinePaymentType;
    this.label = order.paymentLabel ?? '';
    this.changeFor = order.changeFor;
  }
}

export class PublicOrderSelectionDto {
  @ApiProperty({ description: 'Nome da opção no momento do pedido', example: 'Bacon' })
  name: string;

  @ApiProperty({ description: 'Quantidade da opção por unidade do produto', example: 2 })
  quantity: number;

  constructor(name: string, quantity: number) {
    this.name = name;
    this.quantity = quantity;
  }
}

export class PublicOrderItemDto {
  @ApiProperty({ example: 'X-Burguer' })
  name: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ description: 'Observação do cliente. Vazia quando não há', example: 'Sem cebola' })
  observation: string;

  @ApiProperty({ type: [PublicOrderSelectionDto], description: 'Opções escolhidas. Vazio quando não há' })
  selections: PublicOrderSelectionDto[];

  @ApiProperty({ description: 'Total da linha (já multiplicado pela quantidade)', example: 45 })
  total: number;

  constructor(item: OrderItemSource) {
    this.name = item.name;
    this.quantity = item.quantity;
    this.observation = item.observation ?? '';
    this.selections = (item.selectedOptions ?? []).map((option) => new PublicOrderSelectionDto(option.name, option.quantity));
    this.total = item.total;
  }
}

/**
 * Resposta pública do pedido online (POST e GET /public/orders). Recebe a entidade
 * de um pedido online. O id é o token público; o número sequencial vai em number.
 * O subtotal sai da soma das linhas atuais.
 */
export class PublicOrderDto {
  @ApiProperty({ description: 'Token público do pedido, usado na consulta', example: '3f2b8c1e-6a4d-4e9b-9c1a-0d5e7f8a1b2c' })
  id: string;

  @ApiProperty({ description: 'Número do pedido na loja', example: 128 })
  number: number;

  @ApiProperty({ enum: PublicOrderStatus, example: PublicOrderStatus.RECEIVED })
  status: PublicOrderStatus;

  @ApiProperty({ description: 'Data e hora de criação (ISO 8601)', example: '2026-12-04T19:30:00.000Z' })
  createdAt: string;

  @ApiProperty({ enum: PublicFulfillmentType, example: PublicFulfillmentType.DELIVERY })
  fulfillment: PublicFulfillmentType;

  @ApiProperty({ type: PublicOrderCustomerDto })
  customer: PublicOrderCustomerDto;

  @ApiProperty({
    description: 'Endereço de entrega em texto único. Nulo na retirada',
    example: 'Rua das Flores, 123 - Centro (Apto 101)',
    type: String,
    nullable: true,
  })
  address: string | null;

  @ApiProperty({ type: PublicOrderPaymentDto })
  payment: PublicOrderPaymentDto;

  @ApiProperty({ type: [PublicOrderItemDto] })
  items: PublicOrderItemDto[];

  @ApiProperty({ description: 'Soma das linhas, sem a taxa de entrega', example: 45 })
  subtotal: number;

  @ApiProperty({ description: 'Taxa de entrega. 0 na retirada', example: 5 })
  deliveryFee: number;

  @ApiProperty({ example: 50 })
  total: number;

  @ApiProperty({ description: 'Motivo da recusa ou do cancelamento, quando houver', type: String, nullable: true })
  cancelReason: string | null;

  constructor(order: OrderEntity) {
    this.id = order.publicToken!;
    this.number = order.id;
    this.status = (order.onlineStatus ?? '').toLowerCase() as PublicOrderStatus;
    this.createdAt = order.createdAt.toISOString();
    this.fulfillment = order.type === 'PICKUP' ? PublicFulfillmentType.PICKUP : PublicFulfillmentType.DELIVERY;
    this.customer = new PublicOrderCustomerDto(order);
    this.address = order.address;
    this.payment = new PublicOrderPaymentDto(order);
    this.items = order.items.map((item) => new PublicOrderItemDto(item));
    this.subtotal = Number(this.items.reduce((sum, item) => sum + item.total, 0).toFixed(2));
    this.deliveryFee = order.deliveryFee;
    this.total = order.total;
    this.cancelReason = order.cancelReason;
  }
}
