// Opção escolhida pelo cliente num item do pedido online (cópia feita no pedido).
// A quantidade e o preço são por unidade do produto.
export class OrderItemOptionEntity {
  optionId: number;
  materialId: number | null;
  name: string;
  quantity: number;
  price: number;
}

export class OrderItemEntity {
  id: number;
  code: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  serviceCharge: number;
  operatorId: number | null;
  observation: string | null;
  // Só nos itens de pedido online que tiveram opções escolhidas
  selectedOptions: OrderItemOptionEntity[] | null;
  kitchenReadyAt: Date | null;
  orderId: number;
  productId: number;
  createdAt: Date;
  updatedAt: Date;
}

export class OrderEntity {
  id: number;
  type: string;
  locationId: string;
  customerName: string | null;
  table: string | null;
  address: string | null;
  status: string;
  total: number;
  createdAt: Date;
  updatedAt: Date;
  finishedAt: Date | null;
  tableOccupiedUntil: Date | null;
  operatorId: number | null;
  closedByOperatorId: number | null;
  serviceCharge: number;
  items: OrderItemEntity[];
  operator: { id: number; username: string; role: string } | null;
  closedByOperator: { id: number; username: string; role: string } | null;
  waiterOpen: { id: number; username: string; role: string } | null;
  waiterClose: { id: number; username: string; role: string } | null;

  // ---- Pedido online (cardápio web). Nos pedidos do ERP: null, [] ou 0 ----

  // Identifica o pedido como online e é a chave da consulta pública
  publicToken: string | null;
  // RECEIVED, PREPARING, OUT_FOR_DELIVERY, READY_FOR_PICKUP, COMPLETED ou CANCELED
  onlineStatus: string | null;
  // Próximos passos válidos pela rota de avançar status (o cancelamento fica de fora).
  // O front monta os botões a partir desta lista, sem repetir a máquina de estados.
  onlineNextStatuses: string[];
  customerPhone: string | null;
  // PIX, CARD ou CASH, e o nome exibido ao cliente na hora do pedido
  paymentMethod: string | null;
  paymentLabel: string | null;
  changeFor: number | null;
  subtotal: number | null;
  deliveryFee: number;
  acceptedAt: Date | null;
  acceptedByOperatorId: number | null;
  cancelReason: string | null;
}
