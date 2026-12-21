import { describe, it, expect, vi } from 'vitest';

// The product barrel pulls in the product page (and the engine's home renderer);
// these tests only exercise the blocks' pure resolvers.
vi.mock('../../../app/components/product', () => ({ ProductCard: () => null }));
import {
  KAMUI_DEFAULT_BLOCKS,
  pickHomeBlocks,
} from '../../../app/components/home/kamui/kamuiDefaultBlocks';
import {
  KAMUI_CARDS_TOP_DEFAULTS,
  KAMUI_STAGE_PRESET_DEFS,
  resolveStageCards,
} from '../../../app/components/home/kamui/KamuiSectionStageBlock';
import { ratioNumber } from '../../../app/components/home/kamui/kamuiBlockOptions';
import { resolveExGalleryItems } from '../../../app/components/home/kamui/KamuiExCarousel';
import { resolveRailSource } from '../../../app/components/home/kamui/KamuiProductRail';
import { KAMUI_EX_CHARACTERS } from '../../../app/components/home/kamui/kamuiAssets';
import { KAMUI_CATEGORY_PRESET_META } from '../../../app/components/home/kamui/KamuiCategoryBanner';

type Blocks = Parameters<typeof pickHomeBlocks>[0];

describe('home block list', () => {
  const legacy = [{ path: 'enhanced-slider' }, { path: 'brands' }] as unknown as Blocks;
  const kamui = [{ path: 'kamui-hero-banner' }] as unknown as Blocks;

  it('renders the built-in Kamui homepage for an empty store', () => {
    expect(pickHomeBlocks([] as unknown as Blocks, false)).toEqual({
      blocks: KAMUI_DEFAULT_BLOCKS,
      fromStore: false,
    });
  });

  it("keeps a production store's own blocks", () => {
    expect(pickHomeBlocks(legacy, false)).toEqual({ blocks: legacy, fromStore: true });
  });

  it("shows Kamui instead of the local demo store's legacy blocks", () => {
    expect(pickHomeBlocks(legacy, true).fromStore).toBe(false);
  });

  it('always keeps a block list that has Kamui blocks', () => {
    expect(pickHomeBlocks(kamui, true)).toEqual({ blocks: kamui, fromStore: true });
  });

  it('keeps the Kamui homepage order', () => {
    expect(KAMUI_DEFAULT_BLOCKS.map((b) => `${b.path}:${b.preset ?? b.source ?? ''}`)).toEqual([
      'kamui-hero-banner:',
      'kamui-section-stage:gems',
      'kamui-product-rail:latest',
      'kamui-ex-carousel:',
      'kamui-section-stage:ex-tiers',
      'kamui-product-rail:selected',
      'kamui-section-stage:gems-ex',
      'kamui-product-rail:offers',
    ]);
  });
});

describe('section stage cards', () => {
  it('uses the preset cards when the merchant added none', () => {
    expect(resolveStageCards(['android-gems', 'iphone-gems'], [], true)).toEqual([
      { preset: 'android-gems', enable_animation: true },
      { preset: 'iphone-gems', enable_animation: true },
    ]);
  });

  it("fills a card's empty image and link from the preset card at the same position", () => {
    const [first, second] = resolveStageCards(
      ['android-gems', 'iphone-gems'],
      [{ url: '/custom' }, { image: '/mine.webp' }],
      false
    );
    expect(first).toMatchObject({
      preset: 'android-gems',
      image: KAMUI_CATEGORY_PRESET_META['android-gems'].image,
      url: '/custom',
    });
    expect(second).toMatchObject({
      preset: 'custom',
      image: '/mine.webp',
      url: KAMUI_CATEGORY_PRESET_META['iphone-gems'].url,
    });
  });
});

describe('EX gallery items', () => {
  it('shows all built-in characters newest → oldest by default', () => {
    const items = resolveExGalleryItems({}, false, 'ar', false);
    expect(items).toHaveLength(KAMUI_EX_CHARACTERS.length);
    expect(items[0].key).toBe(KAMUI_EX_CHARACTERS[0].id);
    expect(items[0].href.startsWith('/search?q=')).toBe(true);
  });

  it('can reverse the built-in order', () => {
    const items = resolveExGalleryItems({ order: 'oldest' }, false, 'ar', false);
    expect(items[0].key).toBe(KAMUI_EX_CHARACTERS[KAMUI_EX_CHARACTERS.length - 1].id);
  });

  it("shows only the merchant's characters, in the editor's order", () => {
    const items = resolveExGalleryItems(
      {
        characters: [
          { 'characters.image': '/b.webp', 'characters.name': 'B', 'characters.url': '/b' },
          { 'characters.image': '', 'characters.name': 'no image' },
          { 'characters.image': '/a.webp', 'characters.name': { ar: 'أ', en: 'A' } },
        ],
      },
      true,
      'en',
      false
    );
    expect(items.map((i) => [i.image, i.name, i.href])).toEqual([
      ['/b.webp', 'B', '/b'],
      ['/a.webp', 'A', '/products'],
    ]);
  });
});

describe('product rail source', () => {
  it('defaults to the latest products', () => {
    expect(resolveRailSource({})).toEqual({ source: 'latest' });
  });

  it('passes the picked categories and products', () => {
    expect(resolveRailSource({ source: 'categories', categories: [{ value: 5 }] })).toEqual({
      source: 'categories',
      sourceValue: [5],
    });
    expect(resolveRailSource({ source: 'selected', products: ['9', '10'] })).toEqual({
      source: 'selected',
      sourceValue: [9, 10],
    });
  });

  it("keeps the store's featured list when no products are picked", () => {
    expect(resolveRailSource({ source: 'selected', products: [] })).toEqual({ source: 'selected' });
  });
});

describe('gems cards-top layout', () => {
  it('is the built-in layout of the Gems section only', () => {
    expect(KAMUI_STAGE_PRESET_DEFS.gems.layout).toBe('cards-top');
    expect(KAMUI_STAGE_PRESET_DEFS['ex-tiers'].layout).toBeUndefined();
    expect(KAMUI_STAGE_PRESET_DEFS['gems-ex'].layout).toBeUndefined();
  });

  it('uses 3.2:1 cards on wide screens and 10:11 on phones', () => {
    expect(KAMUI_CARDS_TOP_DEFAULTS.cardRatioDesktop).toBe(3.2);
    expect(KAMUI_CARDS_TOP_DEFAULTS.cardRatioMobile).toBeCloseTo(0.9091, 4);
  });

  it('parses Theme Editor ratio strings', () => {
    expect(ratioNumber('1920 / 800', 1)).toBe(2.4);
    expect(ratioNumber('3 / 1', 1)).toBe(3);
    expect(ratioNumber('4', 1)).toBe(4);
    expect(ratioNumber('', 3.2)).toBe(3.2);
    expect(ratioNumber('wide', 3.2)).toBe(3.2);
  });
});
