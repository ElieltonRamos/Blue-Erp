import { HttpStatus } from '@nestjs/common';

// Padrão do token público do pedido (UUID). Token fora do padrão é tratado como pedido inexistente.
export const PUBLIC_ORDER_TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Códigos do corpo do 409, usados pelo cardapio-web para decidir o que mostrar
export const ORDER_CONFLICT_CODE = {
  STORE_CLOSED: 'STORE_CLOSED',
  ORDERS_PAUSED: 'ORDERS_PAUSED',
  ITEMS_UNAVAILABLE: 'ITEMS_UNAVAILABLE',
  TOTAL_CHANGED: 'TOTAL_CHANGED',
} as const;

export type OrderConflictCode = (typeof ORDER_CONFLICT_CODE)[keyof typeof ORDER_CONFLICT_CODE];

export const UNAVAILABLE_REASON = {
  PRODUCT_UNAVAILABLE: 'PRODUCT_UNAVAILABLE',
  OPTION_UNAVAILABLE: 'OPTION_UNAVAILABLE',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
} as const;

export type UnavailableReason = (typeof UNAVAILABLE_REASON)[keyof typeof UNAVAILABLE_REASON];

export interface UnavailableItem {
  productId: number;
  name: string;
  reason: UnavailableReason;
}

// Corpo do 409: items só em ITEMS_UNAVAILABLE e total só em TOTAL_CHANGED (total atual calculado pelo backend)
export interface OrderConflictBody {
  statusCode: number;
  message: string;
  code: OrderConflictCode;
  items?: UnavailableItem[];
  total?: number;
}

export function buildOrderConflictBody(
  code: OrderConflictCode,
  message: string,
  details: { items?: UnavailableItem[]; total?: number } = {},
): OrderConflictBody {
  return { statusCode: HttpStatus.CONFLICT, message, code, ...details };
}

export const ORDER_NOT_FOUND = 'Pedido não encontrado';

export const STORE_CLOSED_MESSAGE = 'A loja está fechada no momento';
export const ORDERS_PAUSED_MESSAGE = 'A loja pausou os pedidos no momento';
export const ITEMS_UNAVAILABLE_MESSAGE = 'Alguns itens não estão mais disponíveis';
export const TOTAL_CHANGED_MESSAGE = 'O total do pedido mudou. Confira os valores e tente novamente';

export const PAYMENT_NOT_ACCEPTED = 'Forma de pagamento não aceita pela loja';
export const CHANGE_FOR_ONLY_CASH = 'O troco só vale para pagamento em dinheiro';
export const CHANGE_FOR_BELOW_TOTAL = 'O troco não pode ser menor que o total do pedido';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export const OPTION_NOT_IN_PRODUCT = (productName: string) => `Opção inválida para o produto ${productName}`;

export const OPTION_DUPLICATED = (productName: string) => `Opção repetida no item ${productName}`;

export const GROUP_MIN_NOT_MET = (productName: string, groupName: string, min: number) =>
  `${productName}: escolha ao menos ${min} em "${groupName}"`;

export const GROUP_MAX_EXCEEDED = (productName: string, groupName: string, max: number) =>
  `${productName}: escolha no máximo ${max} em "${groupName}"`;

export const GROUP_MAX_PER_OPTION_EXCEEDED = (productName: string, groupName: string, max: number) =>
  `${productName}: cada opção de "${groupName}" aceita no máximo ${max}`;

export const MIN_ORDER_NOT_MET = (minOrderValue: number, missing: number) =>
  `Pedido mínimo de ${formatCurrency(minOrderValue)} para entrega. Faltam ${formatCurrency(missing)}`;
