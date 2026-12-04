import { OnlineOrderStatus, OrderType } from 'generated/prisma/client';

// Origem dos pedidos do cardápio online, gravada em Order.locationId.
// Só é usada para exibir e filtrar. Para saber se um pedido é online, o código
// usa isOnlineOrder (publicToken), nunca a comparação deste texto.
export const ONLINE_LOCATION_ID = 'ONLINE';

// Status em que o pedido online pode ser cancelado ou recusado.
// COMPLETED (já entregue) e CANCELED (já cancelado) ficam de fora.
export const CANCELABLE_ONLINE_STATUSES: OnlineOrderStatus[] = [
  OnlineOrderStatus.RECEIVED,
  OnlineOrderStatus.PREPARING,
  OnlineOrderStatus.OUT_FOR_DELIVERY,
  OnlineOrderStatus.READY_FOR_PICKUP,
];

// Para onde volta o andamento ao reabrir um pedido online cancelado: o pedido
// precisa ser aceito de novo, e só no aceite as produções são recriadas.
export const ONLINE_REOPEN_STATUS = OnlineOrderStatus.RECEIVED;

// Mensagens compartilhadas pelo cancelamento, pelo avanço de status e pelo reopen
export const ONLINE_CANCEL_REASON_REQUIRED = 'Informe o motivo do cancelamento do pedido online';
export const ONLINE_ORDER_NOT_CANCELABLE = 'Pedido online já entregue ou cancelado não pode ser cancelado';
export const ONLINE_STATUS_TRANSITION_INVALID = 'Mudança de status inválida para este pedido online';
export const NOT_AN_ONLINE_ORDER = 'Este pedido não é do cardápio online';

// O pedido é online quando tem token público (só pedidos online têm).
export function isOnlineOrder(order: { publicToken: string | null }): boolean {
  return order.publicToken !== null;
}

export function isOnlineOrderCancelable(onlineStatus: OnlineOrderStatus | null): boolean {
  return onlineStatus !== null && CANCELABLE_ONLINE_STATUSES.includes(onlineStatus);
}

/**
 * Próximos passos do andamento online. É a única definição da máquina de estados:
 * a rota de avançar status e o campo onlineNextStatuses da entidade usam esta função.
 *
 * - RECEIVED -> PREPARING (aceitar)
 * - PREPARING -> OUT_FOR_DELIVERY (entrega) ou READY_FOR_PICKUP (retirada)
 * - OUT_FOR_DELIVERY ou READY_FOR_PICKUP -> COMPLETED (entregue; segue aguardando a venda)
 *
 * O cancelamento (e a recusa) não entra aqui: passa pelo cancel do pedido, que
 * recebe o motivo.
 */
export function getOnlineNextStatuses(onlineStatus: OnlineOrderStatus | null, type: OrderType): OnlineOrderStatus[] {
  switch (onlineStatus) {
    case OnlineOrderStatus.RECEIVED:
      return [OnlineOrderStatus.PREPARING];

    case OnlineOrderStatus.PREPARING:
      if (type === OrderType.DELIVERY) return [OnlineOrderStatus.OUT_FOR_DELIVERY];
      if (type === OrderType.PICKUP) return [OnlineOrderStatus.READY_FOR_PICKUP];
      return [];

    case OnlineOrderStatus.OUT_FOR_DELIVERY:
    case OnlineOrderStatus.READY_FOR_PICKUP:
      return [OnlineOrderStatus.COMPLETED];

    default:
      return [];
  }
}

export function canAdvanceOnlineStatus(from: OnlineOrderStatus | null, to: OnlineOrderStatus, type: OrderType): boolean {
  return getOnlineNextStatuses(from, type).includes(to);
}
