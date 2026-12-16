import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { OnlineOrderStatus, OrderStatus, OrderType } from 'generated/prisma/client';
import { IsDateOnly, ValidationMessages, trim } from 'src/common/utils/validation';

export class OrderFiltersDto {
  @ApiPropertyOptional({ description: 'Buscar por nome do cliente', example: 'João' })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O nome do cliente') })
  searchName?: string;

  @ApiPropertyOptional({ description: 'Buscar por número da mesa', example: 'Mesa 5' })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('A mesa') })
  searchTable?: string;

  @ApiPropertyOptional({ description: 'Buscar por garçom que abriu', example: 'Carlos' })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O garçom que abriu') })
  searchWaiterOpen?: string;

  @ApiPropertyOptional({ description: 'Buscar por garçom que fechou', example: 'Ana' })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('O garçom que fechou') })
  searchWaiterClose?: string;

  @ApiPropertyOptional({ description: 'Filtrar por status', enum: OrderStatus, example: OrderStatus.OPEN })
  @IsOptional()
  @IsEnum(OrderStatus, { message: ValidationMessages.IS_ENUM('O status') })
  status?: OrderStatus;

  @ApiPropertyOptional({ description: 'Filtrar por tipo', enum: OrderType, example: OrderType.DINE_IN })
  @IsOptional()
  @IsEnum(OrderType, { message: ValidationMessages.IS_ENUM('O tipo') })
  type?: OrderType;

  @ApiPropertyOptional({
    description: 'Filtrar por andamento do pedido online. Pedidos do ERP não têm andamento online',
    enum: OnlineOrderStatus,
    example: OnlineOrderStatus.RECEIVED,
  })
  @IsOptional()
  @IsEnum(OnlineOrderStatus, { message: ValidationMessages.IS_ENUM('O status online') })
  onlineStatus?: OnlineOrderStatus;

  @ApiPropertyOptional({ description: 'Filtrar por origem do pedido (local ou ONLINE)', example: 'ONLINE' })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: ValidationMessages.IS_STRING('A origem') })
  locationId?: string;

  @ApiPropertyOptional({ description: 'Data de início (formato: AAAA-MM-DD)', example: '2025-02-06' })
  @IsOptional()
  @IsDateOnly('A data inicial')
  startDate?: string;

  @ApiPropertyOptional({ description: 'Data de fim (formato: AAAA-MM-DD)', example: '2025-02-06' })
  @IsOptional()
  @IsDateOnly('A data final')
  endDate?: string;

  @ApiPropertyOptional({ description: 'Número da página', example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('A página') })
  @Min(1, { message: ValidationMessages.MIN('A página', 1) })
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Itens por página', example: 10, default: 10, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('O limite') })
  @Min(1, { message: ValidationMessages.MIN('O limite', 1) })
  limit?: number = 10;
}

export class OrderPaginatedResponseDto {
  @ApiProperty({ description: 'Lista de pedidos', isArray: true })
  data: any[];

  @ApiProperty({ description: 'Total de registros', example: 50 })
  total: number;

  @ApiProperty({ description: 'Página atual', example: 1 })
  page: number;

  @ApiProperty({ description: 'Itens por página', example: 10 })
  limit: number;

  @ApiProperty({ description: 'Total de páginas', example: 5 })
  totalPages: number;
}
