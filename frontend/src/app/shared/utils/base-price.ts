export const basePrice = (product: { price: number; oldPrice?: number | null }): number => product.oldPrice ?? product.price;
