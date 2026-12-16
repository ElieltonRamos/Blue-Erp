import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CreatePublicOrderDto } from './dto/create-public-order.dto';
import { PublicMenuDto } from './dto/public-menu.dto';
import { PublicOrderDto } from './dto/public-order.dto';
import { OnlineMenuService } from './online-menu.service';
import { OnlineOrdersService } from './online-orders.service';

// Rotas públicas, consumidas pelo cardapio-web. Sem JwtAuthGuard nem RolesGuard:
// o que não for do cardápio fica nos módulos autenticados do ERP.
// A gestão dos pedidos online (listar, aceitar, avançar, cancelar) fica no módulo
// autenticado orders.
@ApiTags('Public Menu')
@Public()
@Controller('public')
export class OnlineMenuController {
  constructor(
    private readonly menuService: OnlineMenuService,
    private readonly ordersService: OnlineOrdersService,
  ) {}

  @Get('menu')
  @ApiOperation({
    summary: 'Cardápio público: loja e categorias com produtos',
    description: 'Devolve a loja e as categorias visíveis, com preço vigente, disponibilidade, grupos de opções e imagens.',
  })
  @ApiResponse({ status: 200, description: 'Cardápio completo', type: PublicMenuDto })
  @ApiResponse({ status: 404, description: 'Cardápio indisponível (desativado ou empresa não cadastrada)' })
  getMenu(): Promise<PublicMenuDto> {
    return this.menuService.getMenu();
  }

  @Post('orders')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Enviar pedido do cardápio',
    description:
      'Recebe só ids e quantidades. O backend recalcula preços, valida loja, itens, opções, pedido mínimo e pagamento, e compara o total com expectedTotal.',
  })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Pedido recebido', type: PublicOrderDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Dados inválidos, produto inexistente, opção inválida, limites do grupo, pedido mínimo, pagamento ou troco',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cardápio indisponível (desativado ou empresa não cadastrada)' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description:
      'Corpo com code: STORE_CLOSED, ORDERS_PAUSED, ITEMS_UNAVAILABLE (com items) ou TOTAL_CHANGED (com o total atual)',
  })
  createOrder(@Body() dto: CreatePublicOrderDto): Promise<PublicOrderDto> {
    return this.ordersService.create(dto);
  }

  @Get('orders/:token')
  @ApiOperation({ summary: 'Consultar pedido pelo token público', description: 'O token é o id devolvido no envio do pedido.' })
  @ApiParam({ name: 'token', type: String, description: 'Token público do pedido (UUID)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pedido encontrado', type: PublicOrderDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Pedido não encontrado' })
  findOrderByToken(@Param('token') token: string): Promise<PublicOrderDto> {
    return this.ordersService.findByToken(token);
  }
}
