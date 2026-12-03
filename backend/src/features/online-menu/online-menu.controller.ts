import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PublicMenuDto } from './dto/public-menu.dto';
import { OnlineMenuService } from './online-menu.service';

// Rotas públicas, consumidas pelo cardapio-web. Sem JwtAuthGuard nem RolesGuard:
// o que não for do cardápio fica nos módulos autenticados do ERP.
@ApiTags('Public Menu')
@Public()
@Controller('public')
export class OnlineMenuController {
  constructor(private readonly menuService: OnlineMenuService) {}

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
}
