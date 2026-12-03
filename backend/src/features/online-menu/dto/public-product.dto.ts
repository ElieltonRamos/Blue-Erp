import { ApiProperty } from '@nestjs/swagger';
import { PublicProduct } from '../online-menu.constants';
import { isPromotionActive, resolveCurrentPrice, toPublicImageUrl } from '../online-menu.helpers';
import { PublicOptionGroupDto, PublicOptionSource } from './public-option-group.dto';

// Valores que o catálogo calcula e entrega ao DTO
export interface PublicProductOptions {
  // Instante usado para decidir se a promoção está vigente
  now: Date;
  // PUBLIC_BASE_URL, sem barra final
  baseUrl: string;
  // Disponibilidade do produto (ativo e estoque), já resolvida
  available: boolean;
  // Disponibilidade de cada opção, já resolvida
  isOptionAvailable: (option: PublicOptionSource) => boolean;
}

export class PublicProductDto {
  @ApiProperty({ description: 'ID do produto', example: 1 })
  id: number;

  @ApiProperty({ example: 'Misto Especial' })
  name: string;

  @ApiProperty({ type: String, nullable: true, example: 'Presunto, queijo, ovo e bacon no pão francês' })
  description: string | null;

  @ApiProperty({
    description: 'Preço que o cliente paga: o preço promocional quando há promoção vigente, senão o preço base',
    example: 29.9,
  })
  price: number;

  @ApiProperty({
    description: 'Preço original, só com promoção vigente (exibido riscado). null = sem promoção',
    type: Number,
    nullable: true,
    example: 34.9,
  })
  oldPrice: number | null;

  @ApiProperty({
    description: 'URL absoluta da imagem',
    type: String,
    nullable: true,
    example: 'https://cliente.pedeblue.com.br/uploads/products/3f2b8c1e.webp',
  })
  imageUrl: string | null;

  @ApiProperty({
    description: 'Se o produto pode ser pedido agora (ativo e, com controle de estoque ligado, com estoque)',
    example: true,
  })
  available: boolean;

  @ApiProperty({
    description: 'Se entra no carrossel de promoção: destaque no cadastro, disponível e com promoção vigente',
    example: false,
  })
  featured: boolean;

  @ApiProperty({
    type: [PublicOptionGroupDto],
    description: 'Grupos de opções do produto, na ordem de exibição. Vazio = produto simples',
  })
  optionGroups: PublicOptionGroupDto[];

  constructor(product: PublicProduct, options: PublicProductOptions) {
    const { price, oldPrice } = resolveCurrentPrice(product, options.now);

    this.id = product.id;
    this.name = product.name;
    this.description = product.description;
    this.price = price;
    this.oldPrice = oldPrice;
    this.imageUrl = toPublicImageUrl(product.imageUrl, options.baseUrl);
    this.available = options.available;
    this.featured = product.featured && options.available && isPromotionActive(product, options.now);
    this.optionGroups = product.optionGroups.map((link) => new PublicOptionGroupDto(link, options.isOptionAvailable));
  }
}
