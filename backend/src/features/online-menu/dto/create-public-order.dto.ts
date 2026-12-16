import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ValidationMessages, digits, trim, trimOrNull } from '../../../common/utils/validation';
import { OnlinePaymentType } from '../../company/dto/online-payment-method.dto';

export const MAX_ORDER_ITEMS = 50;
export const MAX_QUANTITY = 99;

export enum PublicFulfillmentType {
  DELIVERY = 'delivery',
  PICKUP = 'pickup',
}

export class CreatePublicOrderCustomerDto {
  @ApiProperty({ description: 'Nome do cliente', example: 'Maria Silva', maxLength: 100 })
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.IS_NOT_BLANK('O nome') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('O nome', 100) })
  name: string;

  @ApiProperty({ description: 'Telefone com DDD, só dígitos (10 ou 11)', example: '31999999999', minLength: 10, maxLength: 11 })
  @Transform(digits)
  @IsString({ message: ValidationMessages.IS_STRING('O telefone') })
  @MinLength(10, { message: ValidationMessages.MIN_LENGTH('O telefone', 10) })
  @MaxLength(11, { message: ValidationMessages.MAX_LENGTH('O telefone', 11) })
  phone: string;
}

export class CreatePublicOrderAddressDto {
  @ApiProperty({ description: 'Rua', example: 'Rua das Flores', maxLength: 100 })
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('A rua') })
  @IsNotEmpty({ message: ValidationMessages.IS_NOT_BLANK('A rua') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('A rua', 100) })
  street: string;

  @ApiProperty({ description: 'Número', example: '123', maxLength: 20 })
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O número') })
  @IsNotEmpty({ message: ValidationMessages.IS_NOT_BLANK('O número') })
  @MaxLength(20, { message: ValidationMessages.MAX_LENGTH('O número', 20) })
  number: string;

  @ApiProperty({ description: 'Bairro', example: 'Centro', maxLength: 100 })
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O bairro') })
  @IsNotEmpty({ message: ValidationMessages.IS_NOT_BLANK('O bairro') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('O bairro', 100) })
  neighborhood: string;

  @ApiPropertyOptional({ description: 'Complemento', example: 'Apto 101', maxLength: 100, type: String, nullable: true })
  @IsOptional()
  @Transform(trimOrNull)
  @IsString({ message: ValidationMessages.IS_STRING('O complemento') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('O complemento', 100) })
  complement?: string | null;
}

export class CreatePublicOrderPaymentDto {
  @ApiProperty({ description: 'Forma de pagamento escolhida', enum: OnlinePaymentType, example: OnlinePaymentType.CASH })
  @IsEnum(OnlinePaymentType, { message: ValidationMessages.IS_ENUM('A forma de pagamento') })
  type: OnlinePaymentType;

  @ApiPropertyOptional({
    description: 'Troco para quanto. Só vale em dinheiro e não pode ser menor que o total do pedido',
    example: 100,
    minimum: 0.01,
    type: Number,
    nullable: true,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.IS_DECIMAL('O troco', 2) })
  @Min(0.01, { message: ValidationMessages.MIN('O troco', 0.01) })
  changeFor?: number | null;
}

export class CreatePublicOrderSelectionDto {
  @ApiProperty({ description: 'ID da opção escolhida', example: 12, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('A opção') })
  @Min(1, { message: ValidationMessages.MIN('A opção', 1) })
  optionId: number;

  @ApiProperty({ description: 'Quantidade da opção por unidade do produto', example: 2, minimum: 1, maximum: MAX_QUANTITY })
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('A quantidade da opção') })
  @Min(1, { message: ValidationMessages.MIN('A quantidade da opção', 1) })
  @Max(MAX_QUANTITY, { message: ValidationMessages.MAX('A quantidade da opção', MAX_QUANTITY) })
  quantity: number;
}

export class CreatePublicOrderItemDto {
  @ApiProperty({ description: 'ID do produto', example: 5, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('O produto') })
  @Min(1, { message: ValidationMessages.MIN('O produto', 1) })
  productId: number;

  @ApiProperty({ description: 'Quantidade do produto', example: 2, minimum: 1, maximum: MAX_QUANTITY })
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('A quantidade') })
  @Min(1, { message: ValidationMessages.MIN('A quantidade', 1) })
  @Max(MAX_QUANTITY, { message: ValidationMessages.MAX('A quantidade', MAX_QUANTITY) })
  quantity: number;

  @ApiPropertyOptional({
    description: 'Observação do cliente para o item',
    example: 'Sem cebola',
    maxLength: 100,
    type: String,
    nullable: true,
  })
  @IsOptional()
  @Transform(trimOrNull)
  @IsString({ message: ValidationMessages.IS_STRING('A observação') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('A observação', 100) })
  observation?: string | null;

  @ApiPropertyOptional({
    description: 'Opções escolhidas. Só ids e quantidades; o preço é calculado pelo backend',
    type: [CreatePublicOrderSelectionDto],
    default: [],
  })
  @IsOptional()
  @IsArray({ message: ValidationMessages.IS_ARRAY('As opções') })
  @ArrayMaxSize(MAX_ORDER_ITEMS, { message: ValidationMessages.ARRAY_MAX_SIZE('As opções', MAX_ORDER_ITEMS) })
  @ValidateNested({ each: true })
  @Type(() => CreatePublicOrderSelectionDto)
  selections: CreatePublicOrderSelectionDto[] = [];
}

export class CreatePublicOrderDto {
  @ApiProperty({ description: 'Entrega ou retirada', enum: PublicFulfillmentType, example: PublicFulfillmentType.DELIVERY })
  @IsEnum(PublicFulfillmentType, { message: ValidationMessages.IS_ENUM('O recebimento') })
  fulfillment: PublicFulfillmentType;

  @ApiProperty({ description: 'Dados do cliente', type: CreatePublicOrderCustomerDto })
  @ValidateNested()
  @Type(() => CreatePublicOrderCustomerDto)
  customer: CreatePublicOrderCustomerDto;

  @ApiPropertyOptional({
    description: 'Endereço de entrega. Obrigatório na entrega; ignorado na retirada',
    type: CreatePublicOrderAddressDto,
    nullable: true,
  })
  @ValidateIf((order: CreatePublicOrderDto) => order.fulfillment === PublicFulfillmentType.DELIVERY)
  @IsNotEmpty({ message: ValidationMessages.IS_NOT_EMPTY('O endereço') })
  @ValidateNested()
  @Type(() => CreatePublicOrderAddressDto)
  address?: CreatePublicOrderAddressDto | null;

  @ApiProperty({ description: 'Pagamento', type: CreatePublicOrderPaymentDto })
  @ValidateNested()
  @Type(() => CreatePublicOrderPaymentDto)
  payment: CreatePublicOrderPaymentDto;

  @ApiProperty({ description: 'Itens do pedido', type: [CreatePublicOrderItemDto], minItems: 1, maxItems: MAX_ORDER_ITEMS })
  @IsArray({ message: ValidationMessages.IS_ARRAY('Os itens') })
  @ArrayNotEmpty({ message: ValidationMessages.ARRAY_NOT_EMPTY('Os itens') })
  @ArrayMaxSize(MAX_ORDER_ITEMS, { message: ValidationMessages.ARRAY_MAX_SIZE('Os itens', MAX_ORDER_ITEMS) })
  @ValidateNested({ each: true })
  @Type(() => CreatePublicOrderItemDto)
  items: CreatePublicOrderItemDto[];

  @ApiProperty({
    description: 'Total que o cliente viu na tela. Se diferir do total calculado pelo backend, o pedido é recusado com 409',
    example: 52.5,
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.IS_DECIMAL('O total esperado', 2) })
  @Min(0, { message: ValidationMessages.MIN('O total esperado', 0) })
  expectedTotal: number;
}
