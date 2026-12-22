import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { KAMUI_LINKS } from '../../home/kamui/kamuiAssets';
import type { AppliedFilter } from './listingData';
import { categoryIdOf } from './listingData';

export type AccountOs = 'android' | 'ios';

/** What a product says about its account. A missing value was not written in the product. */
export interface AccountFacts {
  os: AccountOs[];
  gems?: number;
  stones?: number;
  ex?: number;
  bf?: number;
  rank?: number;
  support?: number;
  /** Hyper Boosts in the account. «3 فل هايبر» counts characters, so it is not one of these. */
  hyper?: number;
}

export const EX_TIERS = ['1-10', '11-20', '21+'] as const;

/** The smallest amounts a visitor can ask for. */
export const MINIMUMS = {
  gems: [2000, 4000, 5000],
  stones: [300, 500, 1000],
  bf: [30, 60, 100],
  rank: [30, 60, 90],
  support: [130, 150, 160],
} as const;
/** Hyper Boost has a slider in place of fixed amounts; 0 asks for nothing. */
export const HYPER_RANGE = { max: 500, step: 5 };

export type MinimumKey = keyof typeof MINIMUMS | 'hyper';
export const MINIMUM_KEYS = [...Object.keys(MINIMUMS), 'hyper'] as MinimumKey[];

export interface AccountFilter {
  os: AccountOs | '';
  tier: (typeof EX_TIERS)[number] | '';
  min: Partial<Record<MinimumKey, number>>;
  priceFrom: string;
  priceTo: string;
  available: boolean;
}

export const NO_FILTER: AccountFilter = {
  os: '',
  tier: '',
  min: {},
  priceFrom: '',
  priceTo: '',
  available: false,
};

/** One spelling for the letters and digits people write in several ways. */
const plain = (text: string) =>
  text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/(\d),(?=\d{3})/g, '$1')
    .toLowerCase();

/** `5000/5400` is a range: the account surely has the smaller one. */
const AMOUNT = String.raw`(\d+)(?:\s*[/-]\s*(\d+))?\s*\+?\s*`;
const before = (words: string) => new RegExp(`${AMOUNT}(?:${words})`);
const after = (words: string) => new RegExp(`(?:${words})\\s*:?\\s*(\\d+)`);

const HYPER = 'هايبر ?بوست|hyper[ -]?boost';

const PATTERNS: Record<Exclude<keyof AccountFacts, 'os'>, RegExp[]> = {
  gems: [before('جوهر|جواهر')],
  stones: [before('حجر|احجار')],
  ex: [before('اكستريم|اكسريم|ex\\b')],
  bf: [before('bf\\b|باونتي فيست'), after('bf|باونتي فيست')],
  rank: [after('رتبه الحساب|رتبه|رانك|rank')],
  support: [after('نسبه الدعم|الدعم|دعم|support')],
  // A number with % after it is the discount in the promotion text.
  hyper: [before(HYPER), new RegExp(`(?:${HYPER})\\s*:?\\s*(\\d+)(?!\\d|\\s*%)`)],
};

function readAmount(patterns: RegExp[], texts: string[]): number | undefined {
  for (const text of texts) {
    for (const pattern of patterns) {
      const found = pattern.exec(text);
      if (found) return Math.min(...found.slice(1).filter(Boolean).map(Number));
    }
  }
  return undefined;
}

/**
 * Reads the account's facts from the product's own name, subtitle, promotion and description, in
 * this order: Salla's product lists carry neither tags nor custom fields.
 */
export function readAccountFacts(
  product: Pick<Product, 'name'> & {
    subtitle?: string | null;
    promotion_title?: string | null;
    description?: string | null;
  }
): AccountFacts {
  const texts = [product.name, product.subtitle, product.promotion_title, product.description]
    .filter((text): text is string => !!text)
    .map(plain);
  const all = texts.join(' ');
  const os: AccountOs[] = [];
  if (/اندرويد|android/.test(all)) os.push('android');
  if (/ايفون|iphone|\bios\b/.test(all)) os.push('ios');
  return {
    os,
    gems: readAmount(PATTERNS.gems, texts),
    stones: readAmount(PATTERNS.stones, texts),
    ex: readAmount(PATTERNS.ex, texts),
    bf: readAmount(PATTERNS.bf, texts),
    rank: readAmount(PATTERNS.rank, texts),
    support: readAmount(PATTERNS.support, texts),
    hyper: readAmount(PATTERNS.hyper, texts),
  };
}

const PAGE_OS = new Map<string | undefined, AccountOs>([
  [categoryIdOf(KAMUI_LINKS.gemsAndroid), 'android'],
  [categoryIdOf(KAMUI_LINKS.gemsExAndroid), 'android'],
  [categoryIdOf(KAMUI_LINKS.gemsIphone), 'ios'],
  [categoryIdOf(KAMUI_LINKS.gemsExIphone), 'ios'],
]);

/** The sections that hold one system only: there the choice would change nothing. */
export const osOfCategory = (categoryId: string | undefined) =>
  categoryId ? PAGE_OS.get(categoryId) : undefined;

const inTier = (count: number | undefined, tier: AccountFilter['tier']) => {
  if (!tier) return true;
  if (!count) return false;
  if (tier === '21+') return count >= 21;
  const [from, to] = tier.split('-').map(Number);
  return count >= from && count <= to;
};

const limit = (text: string) => (text.trim() === '' ? undefined : Number(text));

export function isFiltering(filter: AccountFilter): boolean {
  return !!(
    filter.os ||
    filter.tier ||
    filter.priceFrom ||
    filter.priceTo ||
    filter.available ||
    MINIMUM_KEYS.some((key) => filter.min[key])
  );
}

/** A product that does not mention what the visitor asks for is left out. */
export function matchesAccountFilter(product: Product, filter: AccountFilter): boolean {
  const facts = readAccountFacts(product);
  if (filter.os && !facts.os.includes(filter.os)) return false;
  if (!inTier(facts.ex, filter.tier)) return false;
  if (MINIMUM_KEYS.some((key) => (facts[key] ?? 0) < (filter.min[key] ?? 0))) return false;
  if (filter.available && product.is_out_of_stock) return false;

  const price = Number(product.sale_price || product.price);
  const from = limit(filter.priceFrom);
  const to = limit(filter.priceTo);
  if (from !== undefined && !(price >= from)) return false;
  return !(to !== undefined && !(price <= to));
}

/** The filter in words, for the removable chips above the products. */
export function describeAccountFilter(
  filter: AccountFilter,
  t: (key: string) => string
): AppliedFilter[] {
  const found: AppliedFilter[] = [];
  const add = (key: string, group: string, value: string) =>
    found.push({ group, value, ref: { key } });

  if (filter.os) add('os', t('kamui.filter.os'), t(`kamui.filter.${filter.os}`));
  for (const key of MINIMUM_KEYS) {
    const amount = filter.min[key];
    if (!amount) continue;
    const value = key === 'hyper' ? `${amount} ${t('kamui.filter.or_more')}` : `${amount}+`;
    add(key, t(`kamui.filter.${key}`), value);
  }
  if (filter.tier) add('tier', t('kamui.filter.ex'), filter.tier);
  if (filter.priceFrom || filter.priceTo) {
    const value = [
      filter.priceFrom && `${t('kamui.filter.from')} ${filter.priceFrom}`,
      filter.priceTo && `${t('kamui.filter.to')} ${filter.priceTo}`,
    ];
    add('price', t('kamui.filter.price'), value.filter(Boolean).join(' '));
  }
  if (filter.available) add('available', t('kamui.filter.stock'), t('kamui.filter.available'));
  return found;
}

/** The filter without the choice a chip stands for. */
export function withoutChoice(filter: AccountFilter, key: string): AccountFilter {
  if (key === 'price') return { ...filter, priceFrom: '', priceTo: '' };
  if (key === 'os' || key === 'tier' || key === 'available') {
    return { ...filter, [key]: NO_FILTER[key] };
  }
  return { ...filter, min: { ...filter.min, [key]: undefined } };
}
