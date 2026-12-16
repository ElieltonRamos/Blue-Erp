import { ApiProperty } from '@nestjs/swagger';
import { OnlinePaymentType } from '../../company/dto/online-payment-method.dto';
import { PublicCompany } from '../online-menu.constants';
import { buildStoreAddress, toPublicImageUrl } from '../online-menu.helpers';

type OpeningHourSource = PublicCompany['openingHours'][number];

export class PublicStoreHourDto {
  @ApiProperty({ description: 'Dia da semana: 0 = domingo ... 6 = sábado', minimum: 0, maximum: 6, example: 1 })
  weekday: number;

  @ApiProperty({ description: 'Abertura (HH:mm)', example: '18:00' })
  open: string;

  @ApiProperty({ description: 'Fechamento (HH:mm). Menor que a abertura = termina no dia seguinte', example: '23:00' })
  close: string;

  constructor(hour: OpeningHourSource) {
    this.weekday = hour.weekday;
    this.open = hour.opensAt;
    this.close = hour.closesAt;
  }
}

export class PublicPaymentMethodDto {
  @ApiProperty({ enum: OnlinePaymentType, example: OnlinePaymentType.PIX })
  type: OnlinePaymentType;

  @ApiProperty({ description: 'Nome exibido ao cliente', example: 'Pix' })
  label: string;
}

export class PublicStoreDto {
  @ApiProperty({ description: 'Nome fantasia', example: 'Restaurante Blue' })
  name: string;

  @ApiProperty({
    description: 'Endereço em texto, sem CEP',
    example: 'Rua das Flores, 123 (Apt 101) - Centro, Belo Horizonte/MG',
  })
  address: string;

  @ApiProperty({ example: '(31) 3333-4444' })
  phone: string;

  @ApiProperty({ type: String, nullable: true, description: 'Somente dígitos, com DDD', example: '5533999999999' })
  whatsapp: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'minhaloja' })
  instagram: string | null;

  @ApiProperty({ type: Number, nullable: true, example: -17.0754 })
  latitude: number | null;

  @ApiProperty({ type: Number, nullable: true, example: -42.9515 })
  longitude: number | null;

  @ApiProperty({ description: 'Se a loja aceita pedidos agora: dentro do horário e com pedidos não pausados', example: true })
  isOpen: boolean;

  @ApiProperty({ description: 'Se os pedidos estão pausados pela loja (isOpen fica falso)', example: false })
  ordersPaused: boolean;

  @ApiProperty({
    type: [PublicStoreHourDto],
    description: 'Horários de funcionamento, um item por intervalo. Dia sem intervalo = fechado',
  })
  hours: PublicStoreHourDto[];

  @ApiProperty({ type: Number, nullable: true, description: 'Tempo mínimo de entrega, em minutos', example: 40 })
  deliveryTimeMin: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Tempo máximo de entrega, em minutos', example: 60 })
  deliveryTimeMax: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Tempo de retirada, em minutos', example: 20 })
  takeoutTime: number | null;

  @ApiProperty({ description: 'Taxa de entrega fixa', example: 5 })
  deliveryFee: number;

  @ApiProperty({ description: 'Pedido mínimo, só para entrega (0 = sem mínimo)', example: 10 })
  minOrderValue: number;

  @ApiProperty({ type: [PublicPaymentMethodDto], description: 'Formas de pagamento aceitas' })
  paymentMethods: PublicPaymentMethodDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'URL absoluta do logo',
    example: 'https://cliente.pedeblue.com.br/uploads/logo/3f2b8c1e.png',
  })
  logoUrl: string | null;

  // isOpen vem pronto do OnlineStoreService, que é quem decide "aberto agora"
  // (o mesmo cálculo é usado para recusar pedido com a loja fechada)
  constructor(company: PublicCompany, isOpen: boolean, baseUrl: string) {
    this.name = company.tradeName;
    this.address = buildStoreAddress(company);
    this.phone = company.phone;
    this.whatsapp = company.whatsapp;
    this.instagram = company.instagram;
    this.logoUrl = company.logoUrl;
    this.latitude = company.latitude?.toNumber() ?? null;
    this.longitude = company.longitude?.toNumber() ?? null;
    this.isOpen = isOpen;
    this.ordersPaused = company.onlineOrdersPaused;
    this.hours = company.openingHours.map((hour) => new PublicStoreHourDto(hour));
    this.deliveryTimeMin = company.deliveryTimeMin;
    this.deliveryTimeMax = company.deliveryTimeMax;
    this.takeoutTime = company.takeoutTime;
    this.deliveryFee = company.deliveryFee.toNumber();
    this.minOrderValue = company.minOrderValue.toNumber();
    this.logoUrl = toPublicImageUrl(company.logoUrl, baseUrl);

    // Copia só type e label, para nada além disso do JSON chegar à resposta
    const methods = (company.onlinePaymentMethods as { type: OnlinePaymentType; label: string }[] | null) ?? [];
    this.paymentMethods = methods.map(({ type, label }) => ({ type, label }));
  }
}
