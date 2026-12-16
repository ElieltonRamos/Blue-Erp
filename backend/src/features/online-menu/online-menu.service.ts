import { Injectable } from '@nestjs/common';
import { PublicMenuDto } from './dto/public-menu.dto';
import { OnlineCatalogService } from './online-catalog.service';
import { OnlineStoreService } from './online-store.service';

@Injectable()
export class OnlineMenuService {
  constructor(
    private readonly store: OnlineStoreService,
    private readonly catalog: OnlineCatalogService,
  ) {}

  /**
   * Cardápio público completo: loja e categorias com produtos.
   * 404 se a empresa não existir ou o cardápio estiver desativado (vem do OnlineStoreService).
   */
  async getMenu(): Promise<PublicMenuDto> {
    // Um só "agora" para a loja e para o catálogo concordarem dentro da mesma resposta
    const now = new Date();

    const company = await this.store.findPublicCompany();
    const categories = await this.catalog.buildCategories(company, now);
    const baseUrl = this.catalog.getBaseUrl();

    return new PublicMenuDto(this.store.buildStore(company, baseUrl, now), categories);
  }
}
