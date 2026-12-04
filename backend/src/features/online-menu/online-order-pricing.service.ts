import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';
import { ProductType } from 'generated/prisma/enums';
import { PrismaService } from 'src/common/database/prisma.service';
import { OrderItemOptionEntity } from 'src/orders/entities/order.entity';
import { CreateOnlineOrderItemInput } from 'src/orders/order-online.service';
import { CreatePublicOrderItemDto } from './dto/create-public-order.dto';
import { OnlineCatalogService } from './online-catalog.service';
import { PUBLIC_ACTOR, PUBLIC_PRODUCT_SELECT, PublicCompany } from './online-menu.constants';
import { isOptionAvailable, isProductAvailable, resolveCurrentPrice, resolveGroupRules } from './online-menu.helpers';
import {
  buildOrderConflictBody,
  GROUP_MAX_EXCEEDED,
  GROUP_MAX_PER_OPTION_EXCEEDED,
  GROUP_MIN_NOT_MET,
  ITEMS_UNAVAILABLE_MESSAGE,
  OPTION_DUPLICATED,
  OPTION_NOT_IN_PRODUCT,
  ORDER_CONFLICT_CODE,
  UNAVAILABLE_REASON,
  UnavailableItem,
  UnavailableReason,
} from './online-orders.constants';

const PRODUCT_NOT_FOUND = 'Produto não encontrado';

// Consulta própria do POST. Parte do select público do cardápio e acrescenta só o que a
// gravação do pedido precisa e o cardápio não expõe: o código do produto (OrderItem.code),
// o id da matéria-prima da opção (selectedOptions.materialId) e a visibilidade do produto e
// da categoria (para separar "produto que sumiu do cardápio" de "id que não existe").
const GROUP_LINK_SELECT = PUBLIC_PRODUCT_SELECT.optionGroups.select;
const GROUP_SELECT = GROUP_LINK_SELECT.group.select;
const OPTIONS_SELECT = GROUP_SELECT.options;

const PRICING_PRODUCT_SELECT = {
  ...PUBLIC_PRODUCT_SELECT,
  code: true,
  onlineVisible: true,
  category: { select: { onlineVisible: true } },
  optionGroups: {
    orderBy: PUBLIC_PRODUCT_SELECT.optionGroups.orderBy,
    select: {
      ...GROUP_LINK_SELECT,
      group: {
        select: {
          ...GROUP_SELECT,
          options: { orderBy: OPTIONS_SELECT.orderBy, select: { ...OPTIONS_SELECT.select, materialId: true } },
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

type PricingProduct = Prisma.ProductGetPayload<{ select: typeof PRICING_PRODUCT_SELECT }>;

export interface PricedItems {
  items: CreateOnlineOrderItemInput[];
  subtotal: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class OnlineOrderPricingService {
  private readonly logger = new Logger(OnlineOrderPricingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: OnlineCatalogService,
  ) {}

  private badRequest(message: string, details?: string): BadRequestException {
    this.logger.warn(`${message} (actor=${PUBLIC_ACTOR}${details ? `, ${details}` : ''})`);
    return new BadRequestException(message);
  }

  private addUnavailable(list: UnavailableItem[], product: PricingProduct, reason: UnavailableReason): void {
    if (!list.some((entry) => entry.productId === product.id && entry.reason === reason)) {
      list.push({ productId: product.id, name: product.name, reason });
    }
  }

  // Mesma regra do isProductAvailable: fabricado e semipronto usam o que a composição permite
  // produzir (stockMap); sem composição, e na revenda, vale o estoque gravado do produto
  private availableUnits(product: PricingProduct, stockMap: Map<number, number>): number {
    if (product.productType !== ProductType.RESALE) {
      const producible = stockMap.get(product.id);
      if (producible !== undefined) return producible;
    }

    return product.quantity.toNumber();
  }

  /**
   * Valida os itens do pedido contra o cadastro atual e calcula as linhas com o preço vigente.
   * - 400: produto inexistente, opção que não é do produto ou repetida, limites do grupo
   *   (min, max e maxPerOption) desrespeitados.
   * - 409 ITEMS_UNAVAILABLE: produto fora do cardápio, inativo ou sem estoque; opção indisponível;
   *   quantidade pedida (somada por produto) acima do estoque disponível.
   * Preço da linha = preço vigente do produto + soma das opções (preço x quantidade), vezes a
   * quantidade do produto. Os preços do corpo da requisição não existem: só ids e quantidades.
   */
  async priceItems(company: PublicCompany, items: CreatePublicOrderItemDto[], now: Date = new Date()): Promise<PricedItems> {
    const controlStock = company.onlineMenuControlStock;
    const productIds = [...new Set(items.map((item) => item.productId))];

    const products = await this.prisma.client.product.findMany({
      where: { id: { in: productIds } },
      select: PRICING_PRODUCT_SELECT,
    });

    const productById = new Map(products.map((product) => [product.id, product]));
    const missingIds = productIds.filter((productId) => !productById.has(productId));

    // Id que não existe em nenhum cadastro: o cliente não montou esse item a partir do cardápio,
    // então o pedido está malformado (400). Produto que existe mas deixou de ser visível,
    // ativo ou disponível é outro caso (409 ITEMS_UNAVAILABLE): o cardápio mudou depois que o
    // cliente o carregou, e a resposta lista o que ele precisa ajustar.
    if (missingIds.length > 0) {
      throw this.badRequest(PRODUCT_NOT_FOUND, `produtos=${missingIds.join(',')}`);
    }

    const stockMap = await this.catalog.loadStockMap(products, controlStock);

    const requestedByProduct = new Map<number, number>();
    for (const item of items) {
      requestedByProduct.set(item.productId, (requestedByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    const unavailable: UnavailableItem[] = [];
    const blockedProductIds = new Set<number>();

    for (const product of products) {
      const visible = product.onlineVisible && product.category?.onlineVisible === true;

      if (!visible || !isProductAvailable(product, controlStock, stockMap)) {
        this.addUnavailable(unavailable, product, UNAVAILABLE_REASON.PRODUCT_UNAVAILABLE);
        blockedProductIds.add(product.id);
        continue;
      }

      if (controlStock && (requestedByProduct.get(product.id) ?? 0) > this.availableUnits(product, stockMap)) {
        this.addUnavailable(unavailable, product, UNAVAILABLE_REASON.INSUFFICIENT_STOCK);
        blockedProductIds.add(product.id);
      }
    }

    const pricedItems: CreateOnlineOrderItemInput[] = [];

    for (const item of items) {
      if (blockedProductIds.has(item.productId)) continue;

      pricedItems.push(this.priceLine(productById.get(item.productId)!, item, controlStock, now, unavailable));
    }

    if (unavailable.length > 0) {
      this.logger.warn(
        `Pedido recusado: itens indisponíveis (actor=${PUBLIC_ACTOR}, produtos=${unavailable.map((entry) => entry.productId).join(',')})`,
      );
      throw new ConflictException(
        buildOrderConflictBody(ORDER_CONFLICT_CODE.ITEMS_UNAVAILABLE, ITEMS_UNAVAILABLE_MESSAGE, { items: unavailable }),
      );
    }

    return { items: pricedItems, subtotal: round2(pricedItems.reduce((sum, line) => sum + line.total, 0)) };
  }

  private priceLine(
    product: PricingProduct,
    item: CreatePublicOrderItemDto,
    controlStock: boolean,
    now: Date,
    unavailable: UnavailableItem[],
  ): CreateOnlineOrderItemInput {
    const optionIndex = new Map(
      product.optionGroups.flatMap((link) => link.group.options.map((option) => [option.id, { link, option }] as const)),
    );

    const seenOptionIds = new Set<number>();
    const unitsByGroup = new Map<number, number>();
    const selectedOptions: OrderItemOptionEntity[] = [];
    let optionsPerUnit = 0;

    for (const selection of item.selections) {
      const found = optionIndex.get(selection.optionId);

      if (!found) {
        throw this.badRequest(OPTION_NOT_IN_PRODUCT(product.name), `produto=${product.id}, opcao=${selection.optionId}`);
      }

      if (seenOptionIds.has(selection.optionId)) {
        throw this.badRequest(OPTION_DUPLICATED(product.name), `produto=${product.id}, opcao=${selection.optionId}`);
      }

      seenOptionIds.add(selection.optionId);

      const { link, option } = found;
      const rules = resolveGroupRules(link);

      if (rules.maxPerOption !== null && selection.quantity > rules.maxPerOption) {
        throw this.badRequest(
          GROUP_MAX_PER_OPTION_EXCEEDED(product.name, link.group.name, rules.maxPerOption),
          `produto=${product.id}, grupo=${link.group.id}`,
        );
      }

      if (!isOptionAvailable(option, controlStock)) {
        this.addUnavailable(unavailable, product, UNAVAILABLE_REASON.OPTION_UNAVAILABLE);
      }

      unitsByGroup.set(link.group.id, (unitsByGroup.get(link.group.id) ?? 0) + selection.quantity);
      optionsPerUnit += option.price.toNumber() * selection.quantity;

      selectedOptions.push({
        optionId: option.id,
        materialId: option.materialId,
        name: option.name,
        quantity: selection.quantity,
        price: option.price.toNumber(),
      });
    }

    for (const link of product.optionGroups) {
      const rules = resolveGroupRules(link);
      const units = unitsByGroup.get(link.group.id) ?? 0;

      if (units < rules.min) {
        throw this.badRequest(
          GROUP_MIN_NOT_MET(product.name, link.group.name, rules.min),
          `produto=${product.id}, grupo=${link.group.id}`,
        );
      }

      if (rules.max !== null && units > rules.max) {
        throw this.badRequest(
          GROUP_MAX_EXCEEDED(product.name, link.group.name, rules.max),
          `produto=${product.id}, grupo=${link.group.id}`,
        );
      }
    }

    const unitPrice = round2(resolveCurrentPrice(product, now).price + optionsPerUnit);

    return {
      productId: product.id,
      code: product.code,
      name: product.name,
      quantity: item.quantity,
      unitPrice,
      total: round2(unitPrice * item.quantity),
      observation: item.observation ?? null,
      // null quando não há opções, para a linha poder receber soma no addItems do ERP
      selectedOptions: selectedOptions.length > 0 ? selectedOptions : null,
    };
  }
}
