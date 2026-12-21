/**
 * Product card, category (listing) and product page Theme Editor settings.
 *
 * Settings only change APPEARANCE and VISIBILITY. Prices, stock, options and
 * specs always come from Salla's product management: nothing here makes up data
 * (the discount percentage is worked out from Salla's own `regular_price` and
 * `sale_price`, as the engine's `Product` type says to).
 *
 * Every reader falls back to the built-in Kamui look, and the data attributes
 * are only emitted when a value DIFFERS from that default, so a store with
 * nothing configured renders exactly as before. The matching CSS lives in
 * `app/styles/04-components/kamui-settings-product.scss`.
 *
 * Also reads the older product settings `twilight.json` already declared
 * (`show_tags`, `sticky_add_to_cart`, `imageZoom`, …) so every consumer reads
 * them the same, robust way.
 */
import type { CSSProperties } from 'react';
import {
  getSetting,
  readBool,
  readChoice,
  readColor,
  readNumber,
  readText,
  type SettingsRecord,
} from './settingsValue';

export const CARD_STYLES = ['elevated', 'flat', 'outlined'] as const;
export const CARD_IMAGE_FITS = ['cover', 'contain'] as const;
export const CARD_RADII = ['theme', 'none', 'small', 'large'] as const;
export const DISCOUNT_STYLES = ['badge', 'outline', 'hidden'] as const;
export const GRID_COLUMNS_DESKTOP = ['auto', '3', '4', '5'] as const;
export const GRID_COLUMNS_MOBILE = ['1', '2'] as const;
export const CHAR_FILTER_STYLES = ['circle', 'rounded', 'square'] as const;
export const CHAR_FILTER_SIZES = ['small', 'medium', 'large'] as const;
export const VARIANTS_LAYOUTS = ['default', 'compact', 'list'] as const;
export const SPECS_LAYOUTS = ['grid', 'list', 'table'] as const;
export const BUY_BAR_STYLES = ['default', 'compact'] as const;
export const CARD_LAYOUTS = ['vertical', 'horizontal'] as const;
export const IMAGE_FITS = ['contain', 'cover'] as const;

/** `--kamui-crimson`, the price colour the theme ships with. Saving it means "built-in". */
export const KAMUI_DEFAULT_PRICE_COLOR = '#b91c1c';

/** What the engine's product list asks for when a block sets no limit (`perPage = 16`). */
export const RELATED_LIMIT_DEFAULT = 16;
export const RELATED_LIMIT_MIN = 2;
export const RELATED_LIMIT_MAX = 20;

export interface KamuiCardSettings {
  style: (typeof CARD_STYLES)[number];
  imageFit: (typeof CARD_IMAGE_FITS)[number];
  radius: (typeof CARD_RADII)[number];
  showWishlist: boolean;
  showAddButton: boolean;
  /** Quick-peek exists only on the Kamui OPBR demo cards, not on Salla's card. */
  showQuickPeek: boolean;
  layout: (typeof CARD_LAYOUTS)[number];
}

export interface KamuiPriceSettings {
  /** `''` = the built-in, mode-aware price colour. */
  color: string;
  discountStyle: (typeof DISCOUNT_STYLES)[number];
  showOldPrice: boolean;
  showDiscountPercent: boolean;
}

export interface KamuiListingSettings {
  columnsDesktop: (typeof GRID_COLUMNS_DESKTOP)[number];
  columnsMobile: (typeof GRID_COLUMNS_MOBILE)[number];
  showToolbar: boolean;
  showBreadcrumbs: boolean;
  charFilterStyle: (typeof CHAR_FILTER_STYLES)[number];
  charFilterSize: (typeof CHAR_FILTER_SIZES)[number];
  showFilterThumbs: boolean;
}

export interface KamuiPdpSettings {
  variantsLayout: (typeof VARIANTS_LAYOUTS)[number];
  specsLayout: (typeof SPECS_LAYOUTS)[number];
  showBreadcrumbs: boolean;
  showRating: boolean;
  showShare: boolean;
  showWishlist: boolean;
  showDescription: boolean;
  showSku: boolean;
  showSpecs: boolean;
  showTags: boolean;
  showInstructions: boolean;
  related: boolean;
  /** `''` = the theme's own translation. */
  relatedTitle: string;
  /** `undefined` = whatever the API returns by default. */
  relatedLimit: number | undefined;
  stickyAddToCart: boolean;
  /** The same switch where an unsaved value keeps the bar (the Kamui demo page always had one). */
  stickyBarDefaultOn: boolean;
  buyBarStyle: (typeof BUY_BAR_STYLES)[number];
  imageZoom: boolean;
  galleryFit: (typeof IMAGE_FITS)[number];
}

export interface KamuiProductSettings {
  card: KamuiCardSettings;
  price: KamuiPriceSettings;
  listing: KamuiListingSettings;
  pdp: KamuiPdpSettings;
}

const get = getSetting;

/** A colour only counts when it is set and differs from the shipped default. */
function overrideColor(raw: unknown, builtIn: string): string {
  const color = readColor(raw);
  return color && color.toLowerCase() !== builtIn.toLowerCase() ? color : '';
}

export function readKamuiProductSettings(
  settings: SettingsRecord,
  locale?: string
): KamuiProductSettings {
  const s = settings;
  const relatedRaw = get(s, 'kamui_related_limit');
  return {
    card: {
      style: readChoice(get(s, 'kamui_card_style'), CARD_STYLES, 'elevated'),
      imageFit: readChoice(get(s, 'kamui_card_image_fit'), CARD_IMAGE_FITS, 'cover'),
      radius: readChoice(get(s, 'kamui_card_radius'), CARD_RADII, 'theme'),
      showWishlist: readBool(get(s, 'kamui_card_show_wishlist'), true),
      showAddButton: readBool(get(s, 'kamui_card_show_add_button'), true),
      showQuickPeek: readBool(get(s, 'kamui_card_show_quick_peek'), true),
      layout: readChoice(get(s, 'product_card_layout'), CARD_LAYOUTS, 'vertical'),
    },
    price: {
      color: overrideColor(get(s, 'kamui_price_color'), KAMUI_DEFAULT_PRICE_COLOR),
      discountStyle: readChoice(get(s, 'kamui_discount_style'), DISCOUNT_STYLES, 'badge'),
      showOldPrice: readBool(get(s, 'kamui_show_old_price'), true),
      showDiscountPercent: readBool(get(s, 'kamui_show_discount_percent'), false),
    },
    listing: {
      columnsDesktop: readChoice(get(s, 'kamui_grid_columns_desktop'), GRID_COLUMNS_DESKTOP, 'auto'),
      columnsMobile: readChoice(get(s, 'kamui_grid_columns_mobile'), GRID_COLUMNS_MOBILE, '2'),
      showToolbar: readBool(get(s, 'kamui_listing_show_toolbar'), true),
      showBreadcrumbs: readBool(get(s, 'product_index_show_breadcrumbs'), true),
      charFilterStyle: readChoice(get(s, 'kamui_char_filter_style'), CHAR_FILTER_STYLES, 'rounded'),
      charFilterSize: readChoice(get(s, 'kamui_char_filter_size'), CHAR_FILTER_SIZES, 'medium'),
      showFilterThumbs: readBool(get(s, 'kamui_filter_show_thumbs'), true),
    },
    pdp: {
      variantsLayout: readChoice(get(s, 'kamui_variants_layout'), VARIANTS_LAYOUTS, 'default'),
      specsLayout: readChoice(get(s, 'kamui_specs_layout'), SPECS_LAYOUTS, 'grid'),
      showBreadcrumbs: readBool(get(s, 'product_show_breadcrumbs'), true),
      showRating: readBool(get(s, 'kamui_pdp_show_rating'), true),
      showShare: readBool(get(s, 'kamui_pdp_show_share'), true),
      showWishlist: readBool(get(s, 'kamui_pdp_show_wishlist'), true),
      showDescription: readBool(get(s, 'kamui_pdp_show_description'), true),
      showSku: readBool(get(s, 'kamui_pdp_show_sku'), true),
      showSpecs: readBool(get(s, 'kamui_pdp_show_specs'), true),
      showTags: readBool(get(s, 'show_tags'), true),
      showInstructions: readBool(get(s, 'kamui_pdp_show_instructions'), true),
      related: readBool(get(s, 'kamui_related_products'), true),
      relatedTitle: readText(get(s, 'kamui_related_title'), '', locale),
      relatedLimit:
        relatedRaw === undefined || relatedRaw === null || relatedRaw === ''
          ? undefined
          : readNumber(relatedRaw, RELATED_LIMIT_DEFAULT, RELATED_LIMIT_MIN, RELATED_LIMIT_MAX),
      // The engine adds `is-sticky-product-bar` to <body> on a truthy value; match it.
      stickyAddToCart: readBool(get(s, 'sticky_add_to_cart'), false),
      stickyBarDefaultOn: readBool(get(s, 'sticky_add_to_cart'), true),
      buyBarStyle: readChoice(get(s, 'kamui_mobile_buy_bar_style'), BUY_BAR_STYLES, 'default'),
      imageZoom: readBool(get(s, 'imageZoom'), false),
      galleryFit: readChoice(get(s, 'slider_background_size'), IMAGE_FITS, 'contain'),
    },
  };
}

/** Data attributes (plus an optional style) for a DOM root. Defaults emit nothing. */
export type KamuiAttrs = Record<`data-${string}`, string> & { style?: CSSProperties };

function attrs(
  entries: [name: `data-${string}`, value: string, builtIn: string][],
  style?: CSSProperties
): KamuiAttrs {
  const out = {} as KamuiAttrs;
  for (const [name, value, builtIn] of entries) {
    if (value !== builtIn) out[name] = value;
  }
  if (style && Object.keys(style).length > 0) out.style = style;
  return out;
}

const onOff = (value: boolean) => (value ? 'on' : 'off');

/** Price colour as a CSS variable; empty when the built-in colour applies. */
export function priceStyle(price: KamuiPriceSettings): CSSProperties | undefined {
  return price.color ? ({ '--kamui-price-color': price.color } as CSSProperties) : undefined;
}

/**
 * Attributes for any root that holds product cards (Salla's card wrapper, the
 * Kamui catalog, the Kamui product page with its related rail).
 */
export function cardAttrs(card: KamuiCardSettings, price: KamuiPriceSettings): KamuiAttrs {
  return attrs(
    [
      ['data-kamui-card-style', card.style, 'elevated'],
      ['data-kamui-card-fit', card.imageFit, 'cover'],
      ['data-kamui-card-radius', card.radius, 'theme'],
      ['data-kamui-card-wishlist', onOff(card.showWishlist), 'on'],
      ['data-kamui-card-add', onOff(card.showAddButton), 'on'],
      ['data-kamui-card-peek', onOff(card.showQuickPeek), 'on'],
      ...priceEntries(price),
    ],
    priceStyle(price)
  );
}

function priceEntries(price: KamuiPriceSettings): [`data-${string}`, string, string][] {
  return [
    ['data-kamui-price', price.color ? 'custom' : 'default', 'default'],
    ['data-kamui-discount', price.discountStyle, 'badge'],
    ['data-kamui-old-price', onOff(price.showOldPrice), 'on'],
  ];
}

/** Price / discount attributes alone (the product page's own price figures). */
export function priceAttrs(price: KamuiPriceSettings): KamuiAttrs {
  return attrs(priceEntries(price), priceStyle(price));
}

/** The listing grid (Salla's `ItemsList` grid and the Kamui catalog grid). */
export function listingAttrs(listing: KamuiListingSettings): KamuiAttrs {
  return attrs([
    ['data-kamui-grid-desktop', listing.columnsDesktop, 'auto'],
    ['data-kamui-grid-mobile', listing.columnsMobile, '2'],
  ]);
}

/** The Kamui catalog's filter panel (sidebar and the mobile sheet, which is portalled). */
export function filterAttrs(listing: KamuiListingSettings): KamuiAttrs {
  return attrs([
    ['data-kamui-char-style', listing.charFilterStyle, 'rounded'],
    ['data-kamui-char-size', listing.charFilterSize, 'medium'],
    ['data-kamui-filter-thumbs', onOff(listing.showFilterThumbs), 'on'],
  ]);
}

/** The product page (options, specs, mobile buy bar, gallery zoom). */
export function pdpAttrs(pdp: KamuiPdpSettings): KamuiAttrs {
  return attrs([
    ['data-kamui-variants', pdp.variantsLayout, 'default'],
    ['data-kamui-specs', pdp.specsLayout, 'grid'],
    ['data-kamui-buybar', pdp.buyBarStyle, 'default'],
  ]);
}

/**
 * Discount percentage from Salla's own figures — `regular_price` against the
 * payable price — or `null` when the product is not really discounted.
 */
export function discountPercent(product: {
  is_on_sale?: boolean;
  sale_price?: number | string | null;
  regular_price?: number | string | null;
  price?: number | string | null;
}): number | null {
  if (!product.is_on_sale) return null;
  const regular = Number(product.regular_price);
  const now = Number(product.sale_price || product.price);
  if (!Number.isFinite(regular) || !Number.isFinite(now) || regular <= 0 || now <= 0) return null;
  if (now >= regular) return null;
  const pct = Math.round(((regular - now) / regular) * 100);
  return pct >= 1 && pct < 100 ? pct : null;
}
