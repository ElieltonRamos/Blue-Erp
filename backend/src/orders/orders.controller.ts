import { Controller, Get, Post, Body, Patch, Param, Query, HttpCode, HttpStatus, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { OnlineOrderStatus, OrderStatus, OrderType } from 'generated/prisma/client';
import { OrdersService } from './order.service';
import { OrderItemsService } from './order-items.service';
import { OrderStatusService } from './order-status.service';
import { OrderOnlineService } from './order-online.service';
import { OrderEntity } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { RemoveOrderItemsDto } from './dto/remove-order-items.dto';
import { OrderFiltersDto, OrderPaginatedResponseDto } from './dto/order-filters.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { UpdateOnlineStatusDto } from './dto/update-online-status.dto';
import { JwtAuthGuard, JwtPayload } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReprintOrderDto } from './dto/reprint-order.dto';
import { OrderCleanupService } from './order-cleanup.service';
import { AutoClosedOrderDto } from './dto/auto-closed-order.dto';
import { AddOrderItemsDto } from './dto/add-order-itens.dto';
import { UpdateServiceChargeDto } from './dto/update-service-charge.dto';

@ApiTags('Orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly orderItemsService: OrderItemsService,
    private readonly orderStatusService: OrderStatusService,
    private readonly orderOnlineService: OrderOnlineService,
    private readonly orderCleanupService: OrderCleanupService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar novo pedido' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Pedido criado com sucesso', type: OrderEntity })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dados inválidos' })
  create(@Body() createOrderDto: CreateOrderDto, @CurrentUser() user: JwtPayload): Promise<OrderEntity> {
    return this.ordersService.create(createOrderDto, user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar pedidos com filtros e paginação' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de pedidos', type: OrderPaginatedResponseDto })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiQuery({ name: 'type', required: false, enum: OrderType })
  @ApiQuery({ name: 'onlineStatus', required: false, enum: OnlineOrderStatus })
  @ApiQuery({ name: 'locationId', required: false, type: String, example: 'ONLINE' })
  @ApiQuery({ name: 'searchName', required: false, type: String })
  @ApiQuery({ name: 'searchTable', required: false, type: String })
  @ApiQuery({ name: 'searchWaiterOpen', required: false, type: String })
  @ApiQuery({ name: 'searchWaiterClose', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String, example: '2025-02-06' })
  @ApiQuery({ name: 'endDate', required: false, type: String, example: '2025-02-06' })
  findAll(@Query() filters: OrderFiltersDto): Promise<OrderPaginatedResponseDto> {
    return this.ordersService.findAll(filters);
  }

  @Get('auto-closed')
  @ApiOperation({ summary: 'Listar pedidos fechados automaticamente pelo job de limpeza' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de pedidos fechados pelo sistema', type: [AutoClosedOrderDto] })
  getAutoClosedOrders(): Promise<AutoClosedOrderDto[]> {
    return this.orderCleanupService.findAutoClosed();
  }

  @Get('closed-without-payment')
  @ApiOperation({ summary: 'Listar pedidos fechados sem pagamento' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de pedidos CLOSED sem Sale vinculada', type: [AutoClosedOrderDto] })
  getClosedWithoutPayment(): Promise<AutoClosedOrderDto[]> {
    return this.orderCleanupService.findClosedWithoutPayment();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar pedido por ID' })
  @ApiParam({ name: 'id', type: Number, description: 'ID do pedido' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pedido encontrado', type: OrderEntity })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<OrderEntity> {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.ordersService.update(id, dto, user.role, user.userId);
  }

  @Post(':id/items')
  async addItems(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddOrderItemsDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.orderItemsService.addItems(id, dto, user.userId);
  }

  @Patch(':id/items/decrement')
  async removeItems(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RemoveOrderItemsDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.orderItemsService.removeItems(id, dto, user.role, user.userId);
  }

  @Patch(':id/service-charge')
  async updateServiceCharge(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServiceChargeDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.orderItemsService.updateServiceCharge(id, dto, user.userId);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancelar pedido. Em pedido online, o motivo é obrigatório' })
  @ApiParam({ name: 'id', type: Number, description: 'ID do pedido' })
  @ApiBody({ type: CancelOrderDto, required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pedido cancelado com sucesso', type: OrderEntity })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Pedido já pago, já cancelado, online sem motivo ou online já entregue',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Pedido alterado por outra pessoa durante o cancelamento' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelOrderDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.orderStatusService.cancel(id, dto, user.userId);
  }

  @Patch(':id/online-status')
  @ApiOperation({ summary: 'Aceitar ou avançar o andamento de um pedido online' })
  @ApiParam({ name: 'id', type: Number, description: 'ID do pedido' })
  @ApiBody({ type: UpdateOnlineStatusDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Andamento atualizado com sucesso', type: OrderEntity })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Pedido não é online ou a mudança de status não é permitida' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Andamento alterado por outra pessoa' })
  advanceOnlineStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOnlineStatusDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<OrderEntity> {
    return this.orderOnlineService.advance(id, dto.status, user.userId);
  }

  @Post(':id/reopen')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reabrir pedido' })
  @ApiParam({ name: 'id', type: Number, description: 'ID do pedido' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pedido reaberto com sucesso', type: OrderEntity })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Pedido já aberto, pago, ou mesa ocupada' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  reopen(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload): Promise<OrderEntity> {
    return this.orderStatusService.reopen(id, user.userId);
  }

  @Post(':id/reprint')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Reimprimir pedido' })
  @ApiParam({ name: 'id', type: Number, description: 'ID do pedido' })
  @ApiBody({ type: ReprintOrderDto })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Reimpressão enviada com sucesso' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Nenhum item imprimível' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  reprint(@Param('id', ParseIntPipe) id: number, @Body() dto: ReprintOrderDto, @CurrentUser() user: JwtPayload): Promise<void> {
    return this.ordersService.reprint(id, dto, user.userId);
  }
}
