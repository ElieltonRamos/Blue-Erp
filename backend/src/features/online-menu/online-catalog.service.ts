import { Injectable } from '@nestjs/common';
import { ProductType } from 'generated/prisma/enums';
import { PrismaService } from 'src/common/database/prisma.service';
import { ProductStockService } from '../products/product-stock.service';
import { PublicCategoryDto } from './dto/public-menu.dto';
import { PublicProductDto } from './dto/public-product.dto';
import {
  PUBLIC_CATEGORY_ORDER,
  PUBLIC_CATEGORY_SELECT,
  PUBLIC_PRODUCT_ORDER,
  PUBLIC_PRODUCT_SELECT,
  PublicCompany,
  PublicProduct,
} from './online-menu.constants';
import { isOptionAvailable, isProductAvailable } from './online-menu.helpers';

@Injectable()
export class OnlineCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: ProductStockService,
  ) {}

  // PUBLIC_BASE_URL é validada na subida do backend (main.ts); aqui só é lida
  private getBaseUrl(): string {
    const baseUrl = process.env.PUBLIC_BASE_URL;

    if (!baseUrl) {
      throw new Error('PUBLIC_BASE_URL não configurada');
    }

    return baseUrl;
  }

  // O estoque dos fabricados e semiprontos só é calculado quando é preciso:
  // controle de estoque ligado e pelo menos um produto que não seja de revenda.
  // Público porque o OnlineOrderPricingService reaproveita o mesmo cálculo no POST do pedido.
  async loadStockMap(products: PublicProduct[], controlStock: boolean): Promise<Map<number, number>> {
    const needsComposition = controlStock && products.some((product) => product.productType !== ProductType.RESALE);

    return needsComposition ? this.stock.getAvailableStockMap() : new Map<number, number>();
  }

  /**
   * Categorias visíveis com seus produtos visíveis, já com disponibilidade, preço
   * vigente, grupos de opções e imagem. Categoria sem produto visível sai com
   * products vazio. Produto sem categoria, ou de categoria não visível, fica de fora.
   * O "now" é um só para o cardápio inteiro, para todos os produtos usarem o mesmo instante.
   */
  async buildCategories(company: PublicCompany, now: Date = new Date()): Promise<PublicCategoryDto[]> {
    const controlStock = company.onlineMenuControlStock;
    const baseUrl = this.getBaseUrl();

    const [categories, products] = await Promise.all([
      this.prisma.client.category.findMany({
        where: { onlineVisible: true },
        select: PUBLIC_CATEGORY_SELECT,
        orderBy: PUBLIC_CATEGORY_ORDER,
      }),
      this.prisma.client.product.findMany({
        where: { onlineVisible: true, category: { is: { onlineVisible: true } } },
        select: PUBLIC_PRODUCT_SELECT,
        orderBy: PUBLIC_PRODUCT_ORDER,
      }),
    ]);

    const stockMap = await this.loadStockMap(products, controlStock);

    // Os produtos já vêm ordenados da consulta, então a ordem de cada lista se mantém
    const productsByCategory = new Map<number, PublicProductDto[]>();

    for (const product of products) {
      if (product.categoryId === null) continue;

      const dto = new PublicProductDto(product, {
        now,
        baseUrl,
        available: isProductAvailable(product, controlStock, stockMap),
        isOptionAvailable: (option) => isOptionAvailable(option, controlStock),
      });

      const list = productsByCategory.get(product.categoryId);

      if (list) {
        list.push(dto);
      } else {
        productsByCategory.set(product.categoryId, [dto]);
      }
    }

    return categories.map((category) => new PublicCategoryDto(category, productsByCategory.get(category.id) ?? []));
  }
}
