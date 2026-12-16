interface DecimalLike {
  toNumber(): number;
}

export interface PromotionSource {
  price: DecimalLike;
  promoPrice: DecimalLike | null;
  promoStartsAt: Date | null;
  promoEndsAt: Date | null;
}

export function isPromotionActive(product: PromotionSource, now: Date): boolean {
  return (
    product.promoPrice !== null &&
    product.promoStartsAt !== null &&
    product.promoEndsAt !== null &&
    product.promoStartsAt.getTime() <= now.getTime() &&
    now.getTime() <= product.promoEndsAt.getTime()
  );
}

export function resolveCurrentPrice(product: PromotionSource, now: Date): { price: number; oldPrice: number | null } {
  const price = product.price.toNumber();

  if (product.promoPrice !== null && isPromotionActive(product, now)) {
    return { price: product.promoPrice.toNumber(), oldPrice: price };
  }

  return { price, oldPrice: null };
}
