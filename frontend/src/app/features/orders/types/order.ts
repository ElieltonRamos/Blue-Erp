export interface OrderItemOption {
  optionId: number;
  materialId: number | null;
  name: string;
  quantity: number;
  price: number;
}

export interface OrderItem {
  id?: number;
  productId: number;
  code: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  observation?: string;
  serviceCharge?: number;
  kitchenReadyAt?: Date;
  selectedOptions?: OrderItemOption[] | null;
}

export type OrderStatus = 'OPEN' | 'CLOSED' | 'CANCELED' | 'PAID';
export type OrderType = 'DINE_IN' | 'DELIVERY' | 'PICKUP';
export type OrderLocation = 'LOCAL_01' | 'LOCAL_02' | 'LOCAL_03' | 'DELIVERY' | 'ONLINE';

export type OnlineOrderStatus = 'RECEIVED' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'READY_FOR_PICKUP' | 'COMPLETED' | 'CANCELED';

export type OnlinePaymentType = 'PIX' | 'CARD' | 'CASH';

export interface Order {
  id: number;
  type: OrderType;
  locationId: OrderLocation;
  customerName?: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  table?: string;
  tableNumber?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
  kitchenSentAt?: Date;
  kitchenReadyAt?: Date;
  finishedAt?: Date;
  deliveredAt?: Date;
  tableOccupiedUtil?: Date;
  closedByOperatorId?: number;
  operatorId?: number;
  serviceCharge?: number;
  operator?: {
    id: number;
    username: string;
  };
  waiterOpen?: {
    id: number;
    username: string;
  };
  waiterClose?: {
    id: number;
    username: string;
  };
  publicToken?: string | null;
  onlineStatus?: OnlineOrderStatus | null;
  onlineNextStatuses?: OnlineOrderStatus[];
  customerPhone?: string | null;
  paymentMethod?: OnlinePaymentType | null;
  paymentLabel?: string | null;
  changeFor?: number | null;
  subtotal?: number | null;
  deliveryFee?: number;
  acceptedAt?: Date | null;
  cancelReason?: string | null;
}

export interface ReprintOrderDto {
  items: {
    productId: number;
    name: string;
    quantity: number;
    observation?: string;
  }[];
}

export interface CreateOrderDto {
  type: OrderType;
  locationId: string;
  customerName?: string;
  items: OrderItem[];
  total: number;
  table?: string;
  address?: string;
  operatorId?: number;
  serviceCharge?: number;
}

export interface UpdateOrderDto {
  customerName?: string;
  table?: string;
  address?: string;
  status?: OrderStatus;
}

export interface OrderFilters {
  searchName?: string;
  status?: OrderStatus;
  type?: OrderType;
  searchTable?: string;
  searchWaiterOpen?: string;
  searchWaiterClose?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  locationId?: string;
  onlineStatus?: OnlineOrderStatus;
}

export interface OrderPaginatedResponse {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Product {
  id: number;
  code: string;
  name: string;
  price: number;
  oldPrice?: number | null;
  costPrice: number;
  unit: string;
  quantity: number;
  active: boolean;
  ncm: string;
  cest?: string;
  origin: number;
  csosn?: string;
  cst?: string;
  cstPis?: string;
  cstCofins?: string;
  federalTaxRate?: number;
  stateTaxRate?: number;
  municipalTaxRate?: number;
  productionLocation?: string;
  categoryId?: number;
  category?: {
    id: number;
    name: string;
  };
}

export interface SearchProductDto {
  code?: string;
  name?: string;
  limit?: number;
}

export interface AddOrderItemDto {
  id?: number;
  productId: number;
  observation?: string;
  code?: string;
  name?: string;
  quantity?: number;
  unitPrice?: number;
  total?: number;
  serviceCharge?: number;
}

export interface AddOrderItemsDto {
  items: AddOrderItemDto[];
}

export interface RemoveOrderItemDto {
  id: number;
  quantity: number;
}

export interface RemoveOrderItemsDto {
  items: RemoveOrderItemDto[];
}

export interface UpdateServiceChargeDto {
  enabled: boolean;
  amount: number;
}
