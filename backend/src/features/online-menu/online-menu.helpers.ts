import { OptionGroupType, ProductType } from 'generated/prisma/enums';
import { PublicCompany, PublicProduct, PublicProductGroupLink } from './online-menu.constants';

// Funções puras (sem banco e sem relógio próprio): o "agora" sempre entra por parâmetro.

const MINUTES_IN_DAY = 1440;
const MINUTES_IN_WEEK = 7 * MINUTES_IN_DAY;

// Ordem do Intl em en-US; o índice é o mesmo de OpeningHour.weekday (0 = domingo)
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type AddressSource = Pick<PublicCompany, 'street' | 'number' | 'complement' | 'neighborhood' | 'city' | 'state'>;

type OpeningHourSource = PublicCompany['openingHours'][number];

type PromotionSource = Pick<PublicProduct, 'price' | 'promoPrice' | 'promoStartsAt' | 'promoEndsAt'>;

type StockSource = Pick<PublicProduct, 'id' | 'active' | 'productType' | 'quantity'>;

type OptionSource = PublicProductGroupLink['group']['options'][number];

/**
 * Endereço da loja em texto único:
 * "Rua das Flores, 123 (Apt 101) - Centro, Belo Horizonte/MG" (sem CEP)
 */
export function buildStoreAddress(company: AddressSource): string {
  const complement = company.complement?.trim();
  const street = `${company.street}, ${company.number}${complement ? ` (${complement})` : ''}`;

  return `${street} - ${company.neighborhood}, ${company.city}/${company.state}`;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Minutos desde o início da semana (domingo 00:00) no fuso informado
function getWeekMinutes(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const valueOf = (type: string) => parts.find((part) => part.type === type)?.value ?? '';

  return WEEKDAYS.indexOf(valueOf('weekday')) * MINUTES_IN_DAY + Number(valueOf('hour')) * 60 + Number(valueOf('minute'));
}

/**
 * Se "agora" cai dentro de algum intervalo de funcionamento, no fuso da empresa.
 * - A abertura é inclusiva e o fechamento é exclusivo.
 * - Fechamento menor que a abertura = o intervalo termina no dia seguinte, e
 *   continua valendo na madrugada desse dia.
 * - Sem nenhum intervalo cadastrado = fechado.
 */
export function isWithinOpeningHours(hours: OpeningHourSource[], timezone: string, now: Date): boolean {
  if (hours.length === 0) return false;

  const current = getWeekMinutes(now, timezone);

  return hours.some((hour) => {
    const open = toMinutes(hour.opensAt);
    const duration = (toMinutes(hour.closesAt) - open + MINUTES_IN_DAY) % MINUTES_IN_DAY;
    const start = hour.weekday * MINUTES_IN_DAY + open;

    return (current - start + MINUTES_IN_WEEK) % MINUTES_IN_WEEK < duration;
  });
}

/**
 * Promoção vigente: preço, início e fim preenchidos e "agora" entre início e fim
 * (os dois extremos incluídos). Datas são instantes, então não depende de fuso.
 */
export function isPromotionActive(product: PromotionSource, now: Date): boolean {
  return (
    product.promoPrice !== null &&
    product.promoStartsAt !== null &&
    product.promoEndsAt !== null &&
    product.promoStartsAt.getTime() <= now.getTime() &&
    now.getTime() <= product.promoEndsAt.getTime()
  );
}

/**
 * Preço que o cliente paga e, só com promoção vigente, o preço original (oldPrice)
 * para exibir riscado.
 */
export function resolveCurrentPrice(product: PromotionSource, now: Date): { price: number; oldPrice: number | null } {
  const price = product.price.toNumber();

  if (product.promoPrice !== null && isPromotionActive(product, now)) {
    return { price: product.promoPrice.toNumber(), oldPrice: price };
  }

  return { price, oldPrice: null };
}

/**
 * Se o produto pode ser pedido agora.
 * - Inativo nunca está disponível.
 * - Com o controle de estoque desligado (Company.onlineMenuControlStock), vale só o "ativo".
 * - Com o controle ligado:
 *   - revenda: estoque do produto maior que zero;
 *   - fabricado e semipronto: unidades que a composição permite produzir (stockMap)
 *     maior que zero. Sem composição cadastrada, usa o estoque gravado do produto,
 *     como o syncQuantity do ERP faz.
 * stockMap vem do ProductStockService.getAvailableStockMap.
 */
export function isProductAvailable(product: StockSource, controlStock: boolean, stockMap: Map<number, number>): boolean {
  if (!product.active) return false;
  if (!controlStock) return true;

  if (product.productType !== ProductType.RESALE) {
    const producible = stockMap.get(product.id);
    if (producible !== undefined) return producible > 0;
  }

  return product.quantity.toNumber() > 0;
}

/**
 * Se a opção pode ser escolhida agora: marcada como disponível no cadastro e, com o
 * controle de estoque ligado e matéria-prima ligada à opção, com estoque maior que zero.
 */
export function isOptionAvailable(option: OptionSource, controlStock: boolean): boolean {
  if (!option.available) return false;
  if (!controlStock || option.material === null) return true;

  return option.material.currentStock.toNumber() > 0;
}

/**
 * Regras do grupo neste produto: o override do vínculo, ou o valor do grupo
 * quando o override é null.
 */
export function resolveGroupRules(link: PublicProductGroupLink): {
  min: number;
  max: number | null;
  maxPerOption: number | null;
} {
  return {
    min: link.minOverride ?? link.group.min,
    max: link.maxOverride ?? link.group.max,
    maxPerOption: link.maxPerOptionOverride ?? link.group.maxPerOption,
  };
}

// Tipo do grupo no contrato do cardapio-web (o banco guarda em maiúsculas)
export function toPublicGroupType(type: OptionGroupType): 'single' | 'multiple' {
  return type === OptionGroupType.SINGLE ? 'single' : 'multiple';
}

/**
 * URL absoluta da imagem a partir do caminho relativo guardado no banco
 * (ex.: /uploads/products/{uuid}.webp). baseUrl é a PUBLIC_BASE_URL, sem barra final.
 */
export function toPublicImageUrl(path: string | null, baseUrl: string): string | null {
  if (!path) return null;
  return /^https?:\/\//i.test(path) ? path : `${baseUrl}${path}`;
}
