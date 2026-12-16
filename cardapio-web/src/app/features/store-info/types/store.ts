import { PaymentMethod } from '../../checkout/types/checkout';

export interface StoreHours {
  /** Dia da semana: 0 = domingo ... 6 = sábado. */
  weekday: number;
  /** Abertura (HH:mm). */
  open: string;
  /** Fechamento (HH:mm). Menor que a abertura = termina no dia seguinte. */
  close: string;
}

export interface StoreInfo {
  name: string;
  address: string;
  /** Aceita pedidos agora: dentro do horário e com pedidos não pausados. */
  isOpen: boolean;
  /** Pedidos pausados pela loja (`isOpen` fica falso). */
  ordersPaused: boolean;
  /** Tempo mínimo de entrega, em minutos. */
  deliveryTimeMin: number | null;
  /** Tempo máximo de entrega, em minutos. */
  deliveryTimeMax: number | null;
  /** Tempo de retirada, em minutos. */
  takeoutTime: number | null;
  /** Taxa de entrega fixa. */
  deliveryFee: number;
  /** Valor mínimo dos itens para pedidos de entrega. 0 = sem mínimo. */
  minOrderValue: number;
  /** Logo da loja (favicon e identidade). */
  logoUrl: string | null;
  phone: string;
  /** Somente dígitos, com DDD. */
  whatsapp: string | null;
  instagram: string | null;
  latitude: number | null;
  longitude: number | null;
  /** Um item por intervalo. Dia sem intervalo = fechado. */
  hours: StoreHours[];
  paymentMethods: PaymentMethod[];
}
