import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../../dashboard/types/dashboard';

/** Opção escolhida pelo cliente, já com nome e preço "congelados" no momento da escolha. */
export interface CartSelection {
  groupId: number;
  groupName: string;
  optionId: number;
  name: string;
  /** Preço unitário da opção. */
  price: number;
  quantity: number;
}

export interface CartItem {
  /** Identifica a linha do carrinho (o mesmo produto pode aparecer em várias linhas). */
  lineId: string;
  product: Product;
  selections: CartSelection[];
  quantity: number;
  observation: string;
}

export interface AddToCartInput {
  product: Product;
  selections?: CartSelection[];
  quantity?: number;
  observation?: string;
}

/** Preço de uma unidade do item: preço base + opções escolhidas. */
export const unitPrice = (item: Pick<CartItem, 'product' | 'selections'>) =>
  item.product.price +
  item.selections.reduce((sum, selection) => sum + selection.price * selection.quantity, 0);

/** Total da linha: preço unitário × quantidade. */
export const lineTotal = (item: CartItem) => unitPrice(item) * item.quantity;

const normalize = (input: AddToCartInput): Required<AddToCartInput> => ({
  product: input.product,
  selections: input.selections ?? [],
  quantity: input.quantity ?? 1,
  observation: input.observation ?? '',
});

/** Duas adições com a mesma assinatura viram a mesma linha. */
const signature = (input: Required<AddToCartInput>) =>
  [
    input.product.id,
    input.selections
      .map((selection) => `${selection.optionId}:${selection.quantity}`)
      .sort()
      .join(','),
    input.observation.trim(),
  ].join('|');

/** Atualiza nome e preço das opções pelo cardápio atual. null se alguma opção sumiu ou ficou indisponível. */
const refreshSelections = (
  product: Product,
  selections: CartSelection[],
): CartSelection[] | null => {
  const refreshed: CartSelection[] = [];

  for (const selection of selections) {
    const group = product.optionGroups.find((g) => g.id === selection.groupId);
    const option = group?.options.find((o) => o.id === selection.optionId);
    if (!group || !option || !option.available) return null;

    refreshed.push({
      ...selection,
      groupName: group.name,
      name: option.name,
      price: option.price,
    });
  }

  return refreshed;
};

@Injectable({ providedIn: 'root' })
export class CartService {
  private nextLineId = 1;

  readonly items = signal<CartItem[]>([]);

  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));

  readonly total = computed(() => this.items().reduce((sum, item) => sum + lineTotal(item), 0));

  readonly unitPrice = unitPrice;
  readonly lineTotal = lineTotal;

  add(input: AddToCartInput) {
    const normalized = normalize(input);
    const key = signature(normalized);

    this.items.update((items) => {
      const existing = items.find((item) => signature(item) === key);

      if (existing) {
        return items.map((item) =>
          item.lineId === existing.lineId
            ? { ...item, quantity: item.quantity + normalized.quantity }
            : item,
        );
      }

      return [...items, { lineId: String(this.nextLineId++), ...normalized }];
    });
  }

  /**
   * Substitui o conteúdo de uma linha (edição do item).
   * Se o resultado ficar igual a outra linha, as duas viram uma só.
   */
  replace(lineId: string, input: AddToCartInput) {
    const normalized = normalize(input);
    const key = signature(normalized);

    this.items.update((items) => {
      if (!items.some((item) => item.lineId === lineId)) return items;

      const duplicate = items.find((item) => item.lineId !== lineId && signature(item) === key);

      if (duplicate) {
        return items
          .filter((item) => item.lineId !== lineId)
          .map((item) =>
            item.lineId === duplicate.lineId
              ? { ...item, quantity: item.quantity + normalized.quantity }
              : item,
          );
      }

      return items.map((item) => (item.lineId === lineId ? { ...item, ...normalized } : item));
    });
  }

  increment(lineId: string) {
    this.items.update((items) =>
      items.map((item) =>
        item.lineId === lineId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );
  }

  /** Com quantidade 1, remove a linha do carrinho. */
  decrement(lineId: string) {
    this.items.update((items) =>
      items
        .map((item) => (item.lineId === lineId ? { ...item, quantity: item.quantity - 1 } : item))
        .filter((item) => item.quantity > 0),
    );
  }

  setObservation(lineId: string, observation: string) {
    this.items.update((items) =>
      items.map((item) => (item.lineId === lineId ? { ...item, observation } : item)),
    );
  }

  /**
   * Atualiza produtos, opções e preços do carrinho a partir do cardápio atual.
   * Remove as linhas cujo produto ou opção sumiu ou ficou indisponível e devolve os nomes removidos.
   */
  sync(products: Product[]): string[] {
    const byId = new Map(products.map((product) => [product.id, product]));
    const removed: string[] = [];
    const kept: CartItem[] = [];

    for (const item of this.items()) {
      const product = byId.get(item.product.id);
      const selections = product ? refreshSelections(product, item.selections) : null;

      if (!product || !product.available || !selections) {
        removed.push(item.product.name);
        continue;
      }

      kept.push({ ...item, product, selections });
    }

    this.items.set(kept);
    return removed;
  }

  clear() {
    this.items.set([]);
  }
}
