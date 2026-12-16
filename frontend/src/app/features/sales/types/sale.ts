export enum FiscalStatus {
  PENDENTE = 'PENDENTE',
  EMITIDA = 'EMITIDA',
  CANCELADA = 'CANCELADA',
  ERRO = 'ERRO',
}

export interface SalePayment {
  id: number;
  saleId: number;
  method: string;
  amount: number;
  change: number;
  createdAt: Date;
}

export interface SaleItem {
  id: number;
  itemNumber: number;
  saleId: number;
  productId: number | null;
  serviceId: number | null;
  userId: number | null;
  xProd: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  taxUnit: string | null;
  taxQuantity: number | null;
  taxUnitPrice: number | null;
  composesTotal: number;
  cfop: string | null;
  totalTaxValue: number | null;
  importTaxValue: number | null;
  iofValue: number | null;
  serviceCharge: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDirectSaleDto {
  clientId?: number;
  payments: SalePaymentDto[];
  items: CreateSaleItemDto[];
  discount?: number;
  cfop?: string;
}

export interface UpdateSaleItemDto {
  id?: number;
  type: 'PRODUCT' | 'SERVICE';
  productId?: number;
  serviceId?: number;
  userId?: number;
  quantity: number;
  unitPrice: number;
}

export interface UpdateSaleDto {
  clientId?: number;
  payments?: SalePaymentDto[];
  items?: UpdateSaleItemDto[];
  discount?: number;
  serviceCharge?: number;
  isPaid?: boolean;
  fiscalStatus?: FiscalStatus;
  cfop?: string;
}

export interface SaleClient {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  cpf: string | null;
  active: boolean;
}

export interface SaleOperator {
  id: number;
  username: string;
  role: string;
}

export interface Sale {
  id: number;
  clientId: number;
  client: SaleClient;
  userOperator: string;
  operatorId: number | null;
  operator: SaleOperator | null;
  date: Date;
  payments: SalePayment[];
  totalProductsWithoutDiscount: number;
  discount: number;
  total: number;
  profitSale: number;
  isPaid: boolean;
  cfop: string;
  fiscalStatus: FiscalStatus;
  fiscalKey: string | null;
  fiscalProtocol?: string;
  fiscalEmitDate: Date | null;
  fiscalXml: string | null;
  fiscalModel: '55' | '65' | null;
  createdAt: Date;
  updatedAt: Date;
  serviceCharge: number;
  orderId: number | null;
  documentId: number | null;
  items?: SaleItem[];
}

export interface SalePaymentDto {
  method: string;
  amount: number;
  change?: number;
}

export interface CreateSaleItemDto {
  productId?: number;
  serviceId?: number;
  quantity: number;
  unitPrice: number;
}

export interface CreateSaleDto {
  clientId?: number;
  payments: SalePaymentDto[];
  items: CreateSaleItemDto[];
  discount?: number;
  cfop?: string;
}

export interface SaleFilters {
  page?: number;
  limit?: number;
  clientId?: number;
  clientName?: string;
  operatorId?: number;
  paymentMethod?: string;
  fiscalStatus?: FiscalStatus;
  isPaid?: boolean;
  fiscalKey?: string;
  startDate?: string;
  endDate?: string;
}

export interface SalePaginatedResponse {
  data: Sale[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MarkAsReceivedDto {
  salesIds: number[];
}

export type CartItemType = 'PRODUCT' | 'SERVICE';

export interface CartItem {
  id: number;
  code: string;
  name: string;
  price: number;
  oldPrice?: number | null;
  quantity: number;
  type: CartItemType;
}
