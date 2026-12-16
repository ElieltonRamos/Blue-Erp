/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { OrderEntity, OrderItemOptionEntity } from './entities/order.entity';
import { getOnlineNextStatuses } from './order-online.constants';

export const ORDER_INCLUDE_FULL = {
  items: { include: { product: { select: { id: true, productionLocation: true, productType: true } } } },
  operator: { select: { id: true, username: true, role: true } },
  closedByOperator: { select: { id: true, username: true, role: true } },
};

export const ORDER_INCLUDE_ITEMS_FULL = {
  items: { include: { productions: true, product: { select: { id: true, productType: true, productionLocation: true } } } },
  operator: { select: { id: true, username: true, role: true } },
  closedByOperator: { select: { id: true, username: true, role: true } },
};

export const ORDER_INCLUDE_BASIC = {
  items: true,
  operator: { select: { id: true, username: true, role: true } },
  closedByOperator: { select: { id: true, username: true, role: true } },
};

function toNumberOrNull(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function mapSelectedOptions(value: unknown): OrderItemOptionEntity[] | null {
  if (!Array.isArray(value)) return null;

  return value.map((option: any) => ({
    optionId: Number(option.optionId),
    materialId: option.materialId ?? null,
    name: option.name,
    quantity: Number(option.quantity),
    price: Number(option.price),
  }));
}

export function mapOrderToEntity(order: any): OrderEntity {
  return {
    id: order.id,
    type: order.type,
    locationId: order.locationId,
    customerName: order.customerName,
    table: order.table,
    address: order.address,
    status: order.status,
    total: Number(order.total),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    finishedAt: order.finishedAt,
    tableOccupiedUntil: order.tableOccupiedUntil,
    operatorId: order.operatorId,
    closedByOperatorId: order.closedByOperatorId,
    serviceCharge: Number(order.serviceCharge ?? 0),
    waiterOpen: order.operator ?? null,
    waiterClose: order.closedByOperator ?? null,
    operator: order.operator ?? null,
    closedByOperator: order.closedByOperator ?? null,
    publicToken: order.publicToken ?? null,
    onlineStatus: order.onlineStatus ?? null,
    onlineNextStatuses: getOnlineNextStatuses(order.onlineStatus ?? null, order.type),
    customerPhone: order.customerPhone ?? null,
    paymentMethod: order.paymentMethod ?? null,
    paymentLabel: order.paymentLabel ?? null,
    changeFor: toNumberOrNull(order.changeFor),
    subtotal: toNumberOrNull(order.subtotal),
    deliveryFee: Number(order.deliveryFee ?? 0),
    acceptedAt: order.acceptedAt ?? null,
    acceptedByOperatorId: order.acceptedByOperatorId ?? null,
    cancelReason: order.cancelReason ?? null,
    items:
      order.items?.map((item: any) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        total: Number(item.total),
        serviceCharge: Number(item.serviceCharge ?? 0),
        operatorId: item.operatorId ?? null,
        kitchenReadyAt: item.kitchenReadyAt,
        orderId: item.orderId,
        productId: item.productId,
        observation: item.observation ?? null,
        selectedOptions: mapSelectedOptions(item.selectedOptions),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })) || [],
  };
}
