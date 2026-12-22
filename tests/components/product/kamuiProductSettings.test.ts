import { describe, it, expect } from 'vitest';
import {
  cardAttrs,
  discountPercent,
  listingAttrs,
  pdpAttrs,
  priceAttrs,
  readKamuiProductSettings,
  RELATED_LIMIT_MAX,
  RELATED_LIMIT_MIN,
} from '../../../app/lib/theme/kamuiProductSettings';

describe('readKamuiProductSettings defaults', () => {
  const s = readKamuiProductSettings(undefined);

  it('keeps the built-in look when nothing is configured', () => {
    expect(s.card).toMatchObject({
      style: 'elevated',
      imageFit: 'contain',
      radius: 'theme',
      showWishlist: true,
      showAddButton: true,
      layout: 'vertical',
    });
    expect(s.price).toEqual({
      color: '',
      discountStyle: 'badge',
      showOldPrice: true,
      showDiscountPercent: false,
    });
    expect(s.listing).toMatchObject({
      columnsDesktop: 'auto',
      columnsMobile: '2',
      showToolbar: true,
      filterStyle: 'side',
      showExPicker: true,
    });
    expect(s.pdp).toMatchObject({
      variantsLayout: 'default',
      specsLayout: 'grid',
      showRating: true,
      showShare: true,
      showWishlist: true,
      showDescription: true,
      showSku: true,
      showSpecs: true,
      showTags: true,
      showInstructions: true,
      related: true,
      relatedTitle: '',
      relatedLimit: undefined,
      buyBarStyle: 'default',
      imageZoom: false,
      galleryFit: 'contain',
    });
  });

  it('emits no attributes for the defaults', () => {
    expect(cardAttrs(s.card, s.price)).toEqual({});
    expect(priceAttrs(s.price)).toEqual({});
    expect(listingAttrs(s.listing)).toEqual({});
    expect(pdpAttrs(s.pdp)).toEqual({});
  });
});

describe('readKamuiProductSettings values', () => {
  it('reads dropdowns in every shape Salla sends', () => {
    const s = readKamuiProductSettings({
      kamui_card_style: [{ value: 'outlined' }],
      kamui_card_radius: { value: 'large' },
      kamui_grid_columns_desktop: '5',
      kamui_grid_columns_mobile: [{ value: '1' }],
    });
    expect(s.card.style).toBe('outlined');
    expect(s.card.radius).toBe('large');
    expect(s.listing.columnsDesktop).toBe('5');
    expect(s.listing.columnsMobile).toBe('1');
  });

  it('ignores unknown dropdown values', () => {
    const s = readKamuiProductSettings({ kamui_card_style: 'neon', kamui_specs_layout: 'x' });
    expect(s.card.style).toBe('elevated');
    expect(s.pdp.specsLayout).toBe('grid');
  });

  it('treats the shipped crimson as "built-in" and rejects unsafe colours', () => {
    expect(readKamuiProductSettings({ kamui_price_color: '#B91C1C' }).price.color).toBe('');
    expect(readKamuiProductSettings({ kamui_price_color: 'red;x' }).price.color).toBe('');
    expect(readKamuiProductSettings({ kamui_price_color: '#0f766e' }).price.color).toBe('#0f766e');
  });

  it('clamps the related products count', () => {
    expect(readKamuiProductSettings({ kamui_related_limit: 1 }).pdp.relatedLimit).toBe(
      RELATED_LIMIT_MIN
    );
    expect(readKamuiProductSettings({ kamui_related_limit: '99' }).pdp.relatedLimit).toBe(
      RELATED_LIMIT_MAX
    );
    expect(readKamuiProductSettings({ kamui_related_limit: 8 }).pdp.relatedLimit).toBe(8);
  });

  it('reads the multilanguage related title for the current locale', () => {
    const raw = { kamui_related_title: { ar: 'قد يعجبك', en: 'You may like' } };
    expect(readKamuiProductSettings(raw, 'ar').pdp.relatedTitle).toBe('قد يعجبك');
    expect(readKamuiProductSettings(raw, 'en').pdp.relatedTitle).toBe('You may like');
  });

  it('reads the older product switches robustly', () => {
    const s = readKamuiProductSettings({
      show_tags: '0',
      product_show_breadcrumbs: false,
      sticky_add_to_cart: true,
      imageZoom: 1,
      slider_background_size: [{ value: 'cover' }],
    });
    expect(s.pdp.showTags).toBe(false);
    expect(s.pdp.showBreadcrumbs).toBe(false);
    expect(s.pdp.stickyAddToCart).toBe(true);
    expect(s.pdp.imageZoom).toBe(true);
    expect(s.pdp.galleryFit).toBe('cover');
  });

  it('keeps the Kamui preview sticky bar on until the switch is saved off', () => {
    expect(readKamuiProductSettings({}).pdp.stickyBarDefaultOn).toBe(true);
    expect(readKamuiProductSettings({ sticky_add_to_cart: false }).pdp.stickyBarDefaultOn).toBe(
      false
    );
  });

  it('turns changed values into data attributes and the price variable', () => {
    const s = readKamuiProductSettings({
      kamui_card_style: 'flat',
      kamui_card_show_wishlist: false,
      kamui_price_color: '#0f766e',
      kamui_discount_style: 'hidden',
      kamui_show_old_price: false,
      kamui_variants_layout: 'list',
      kamui_grid_columns_desktop: '5',
      kamui_listing_show_ex: false,
      kamui_listing_filter_style: [{ value: 'strip' }],
    });
    expect(cardAttrs(s.card, s.price)).toEqual({
      'data-kamui-card-style': 'flat',
      'data-kamui-card-wishlist': 'off',
      'data-kamui-price': 'custom',
      'data-kamui-discount': 'hidden',
      'data-kamui-old-price': 'off',
      style: { '--kamui-price-color': '#0f766e' },
    });
    expect(pdpAttrs(s.pdp)).toEqual({ 'data-kamui-variants': 'list' });
    expect(listingAttrs(s.listing)).toEqual({ 'data-kamui-grid-desktop': '5' });
    expect(s.listing.showExPicker).toBe(false);
    expect(s.listing.filterStyle).toBe('strip');
  });
});

describe('discountPercent', () => {
  it("works the percentage out from Salla's own prices", () => {
    expect(discountPercent({ is_on_sale: true, sale_price: 75, regular_price: 100 })).toBe(25);
    expect(discountPercent({ is_on_sale: true, sale_price: '66.6', regular_price: '100' })).toBe(
      33
    );
  });

  it('shows nothing for a product that is not really discounted', () => {
    expect(discountPercent({ is_on_sale: false, sale_price: 75, regular_price: 100 })).toBeNull();
    expect(discountPercent({ is_on_sale: true, sale_price: 100, regular_price: 100 })).toBeNull();
    expect(discountPercent({ is_on_sale: true, sale_price: null, regular_price: 0 })).toBeNull();
  });
});
