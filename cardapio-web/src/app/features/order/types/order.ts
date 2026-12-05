import { PaymentType } from '../../checkout/types/checkout';

export type FulfillmentType = 'delivery' | 'pickup';

export type OrderStatus =
  | 'received'
  | 'preparing'
  | 'out_for_delivery'
  | 'ready_for_pickup'
  | 'completed'
  | 'canceled';

export interface OrderCustomer {
  name: string;
  /** Somente dígitos, com DDD. */
  phone: string;
}

/** Endereço enviado na criação do pedido. Na resposta, o endereço vem em texto único. */
export interface OrderAddress {
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
}

export interface OrderPayment {
  type: PaymentType;
  /** Valor com que o cliente vai pagar, para calcular o troco (só em dinheiro). */
  changeFor: number | null;
}

/** Item enviado ao criar o pedido. O backend recalcula os preços a partir dos ids. */
export interface OrderItemRequest {
  productId: number;
  quantity: number;
  observation: string;
  selections: { optionId: number; quantity: number }[];
}

/** Corpo do POST /api/public/orders. */
export interface OrderRequest {
  fulfillment: FulfillmentType;
  customer: OrderCustomer;
  /** null na retirada. */
  address: OrderAddress | null;
  payment: OrderPayment;
  items: OrderItemRequest[];
  /** Total que o cliente viu na tela. Se diferir do calculado pelo backend, o pedido é recusado com 409. */
  expectedTotal: number;
}

export interface OrderItem {
  name: string;
  quantity: number;
  observation: string;
  selections: { name: string; quantity: number }[];
  /** Total da linha (já multiplicado pela quantidade). */
  total: number;
}

/** Resposta do POST /api/public/orders e do GET /api/public/orders/:token. */
export interface Order {
  /** Token público do pedido, usado na consulta e na rota de acompanhamento. */
  id: string;
  /** Número do pedido na loja. */
  number: number;
  status: OrderStatus;
  createdAt: string;
  fulfillment: FulfillmentType;
  customer: OrderCustomer;
  /** Endereço de entrega em texto único. null na retirada. */
  address: string | null;
  payment: OrderPayment & { label: string };
  items: OrderItem[];
  /** Soma das linhas, sem a taxa de entrega. */
  subtotal: number;
  deliveryFee: number;
  total: number;
  /** Motivo da recusa ou do cancelamento, quando houver. */
  cancelReason: string | null;
}
