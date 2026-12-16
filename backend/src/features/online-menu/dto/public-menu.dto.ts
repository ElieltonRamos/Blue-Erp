import { ApiProperty } from '@nestjs/swagger';
import { PublicCategory } from '../online-menu.constants';
import { PublicProductDto } from './public-product.dto';
import { PublicStoreDto } from './public-store.dto';

export class PublicCategoryDto {
  @ApiProperty({ description: 'ID da categoria', example: 1 })
  id: number;

  @ApiProperty({ example: 'Lanches' })
  name: string;

  @ApiProperty({
    type: [PublicProductDto],
    description: 'Produtos visíveis da categoria, na ordem de exibição. Vazio quando a categoria não tem produto visível',
  })
  products: PublicProductDto[];

  constructor(category: PublicCategory, products: PublicProductDto[]) {
    this.id = category.id;
    this.name = category.name;
    this.products = products;
  }
}

export class PublicMenuDto {
  @ApiProperty({ type: PublicStoreDto, description: 'Dados da loja' })
  store: PublicStoreDto;

  @ApiProperty({ type: [PublicCategoryDto], description: 'Categorias visíveis, na ordem de exibição' })
  categories: PublicCategoryDto[];

  constructor(store: PublicStoreDto, categories: PublicCategoryDto[]) {
    this.store = store;
    this.categories = categories;
  }
}
