import { Product } from '../../features/dashboard/types/dashboard';

export function startingPrice(product: Product): number | null {
  let extras = 0;
  let hasRequiredGroup = false;

  for (const group of product.optionGroups) {
    if (group.min <= 0) continue;
    hasRequiredGroup = true;

    const prices = group.options
      .filter((option) => option.available)
      .map((option) => option.price)
      .sort((a, b) => a - b);
    const perOption = group.maxPerOption ?? Infinity;
    let remaining = group.min;

    for (const price of prices) {
      if (remaining <= 0) break;
      const units = Math.min(remaining, perOption);
      extras += price * units;
      remaining -= units;
    }

    if (remaining > 0) return null;
  }

  if (!hasRequiredGroup) return null;

  const total = Number((product.price + extras).toFixed(2));
  return total > product.price ? total : null;
}
