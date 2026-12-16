import { Prisma } from 'generated/prisma/client';

// Ator dos logs das rotas públicas (sem usuário autenticado)
export const PUBLIC_ACTOR = 'publico';

export const MENU_UNAVAILABLE = 'Cardápio indisponível';

// As consultas usam select, e não include, de propósito: só saem do banco os
// campos que o cardápio público precisa. Custo, código, dados fiscais, certificado
// e outros campos internos nunca são carregados, então não têm como vazar na resposta.

export const PUBLIC_COMPANY_SELECT = {
  tradeName: true,
  street: true,
  number: true,
  complement: true,
  neighborhood: true,
  city: true,
  state: true,
  phone: true,
  whatsapp: true,
  instagram: true,
  logoUrl: true,
  latitude: true,
  longitude: true,
  timezone: true,
  onlineMenuEnabled: true,
  onlineOrdersPaused: true,
  onlineMenuControlStock: true,
  deliveryTimeMin: true,
  deliveryTimeMax: true,
  takeoutTime: true,
  deliveryFee: true,
  minOrderValue: true,
  onlinePaymentMethods: true,
  openingHours: { select: { weekday: true, opensAt: true, closesAt: true }, orderBy: [{ weekday: 'asc' }, { opensAt: 'asc' }] },
} satisfies Prisma.CompanySelect;

export const PUBLIC_CATEGORY_SELECT = { id: true, name: true } satisfies Prisma.CategorySelect;

export const PUBLIC_CATEGORY_ORDER = [
  { onlineSortOrder: 'asc' },
  { name: 'asc' },
  { id: 'asc' },
] satisfies Prisma.CategoryOrderByWithRelationInput[];

export const PUBLIC_PRODUCT_SELECT = {
  id: true,
  name: true,
  description: true,
  imageUrl: true,
  price: true,
  promoPrice: true,
  promoStartsAt: true,
  promoEndsAt: true,
  featured: true,
  // Usados só para calcular a disponibilidade; não vão para a resposta
  active: true,
  productType: true,
  quantity: true,
  categoryId: true,
  optionGroups: {
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: {
      minOverride: true,
      maxOverride: true,
      maxPerOptionOverride: true,
      group: {
        select: {
          id: true,
          name: true,
          type: true,
          min: true,
          max: true,
          maxPerOption: true,
          options: {
            orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              name: true,
              price: true,
              available: true,
              // Só o estoque da matéria-prima ligada, para a disponibilidade da opção
              material: { select: { currentStock: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

export const PUBLIC_PRODUCT_ORDER = [
  { onlineSortOrder: 'asc' },
  { name: 'asc' },
  { id: 'asc' },
] satisfies Prisma.ProductOrderByWithRelationInput[];

export type PublicCompany = Prisma.CompanyGetPayload<{ select: typeof PUBLIC_COMPANY_SELECT }>;

export type PublicCategory = Prisma.CategoryGetPayload<{ select: typeof PUBLIC_CATEGORY_SELECT }>;

export type PublicProduct = Prisma.ProductGetPayload<{ select: typeof PUBLIC_PRODUCT_SELECT }>;

// Grupo de opções vinculado a um produto (com os overrides do vínculo)
export type PublicProductGroupLink = PublicProduct['optionGroups'][number];
