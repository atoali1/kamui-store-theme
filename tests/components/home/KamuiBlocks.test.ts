import { describe, it, expect, vi } from 'vitest';

// The product barrel pulls in the product page (and the engine's home renderer);
// these tests only exercise the blocks' pure resolvers.
vi.mock('../../../app/components/product', () => ({ ProductCard: () => null }));
import {
  KAMUI_DEFAULT_BLOCKS,
  pickHomeBlocks,
} from '../../../app/components/home/kamui/kamuiDefaultBlocks';
import {
  KAMUI_STAGE_PRESET_DEFS,
  resolveStageCards,
} from '../../../app/components/home/kamui/KamuiSectionStageBlock';
import { resolveExGalleryItems } from '../../../app/components/home/kamui/KamuiExCarousel';
import { resolveRailSource } from '../../../app/components/home/kamui/KamuiProductRail';
import { KAMUI_EX_CHARACTERS, KAMUI_LINKS } from '../../../app/components/home/kamui/kamuiAssets';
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
  const name = (key: string) => key;

  it('shows all built-in characters newest → oldest by default', () => {
    const items = resolveExGalleryItems({}, name, 'ar');
    expect(items).toHaveLength(KAMUI_EX_CHARACTERS.length);
    expect(items[0].key).toBe(KAMUI_EX_CHARACTERS[0].id);
    expect(items[0].name).toBe(`kamui.ex.${KAMUI_EX_CHARACTERS[0].id}`);
    expect(items[0].href.startsWith('/search?q=')).toBe(true);
  });

  it('can reverse the built-in order', () => {
    const items = resolveExGalleryItems({ order: 'oldest' }, name, 'ar');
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
      name,
      'en'
    );
    expect(items.map((i) => [i.image, i.name, i.href])).toEqual([
      ['/b.webp', 'B', '/b'],
      ['/a.webp', 'A', KAMUI_LINKS.offers],
    ]);
  });
});

describe('product rail source', () => {
  it('defaults to the latest products, or the offers while there are none', () => {
    expect(resolveRailSource({})).toEqual({ source: 'latest', fallbackSource: 'offers' });
    expect(resolveRailSource({ source: 'offers' })).toEqual({ source: 'offers' });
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

  it('never asks for picked products when none are picked (Salla rejects that request)', () => {
    expect(resolveRailSource({ source: 'selected', products: [] })).toEqual({
      source: 'sales',
      fallbackSource: 'offers',
    });
  });
});

describe('section stage presets', () => {
  it('shows two wide cards for Gems and three tall ones for the EX tiers', () => {
    const formats = (cards: (typeof KAMUI_STAGE_PRESET_DEFS)['gems']['cards']) =>
      cards.map((card) => KAMUI_CATEGORY_PRESET_META[card].format);
    expect(formats(KAMUI_STAGE_PRESET_DEFS.gems.cards)).toEqual(['wide', 'wide']);
    expect(formats(KAMUI_STAGE_PRESET_DEFS['ex-tiers'].cards)).toEqual(['tall', 'tall', 'tall']);
    expect(formats(KAMUI_STAGE_PRESET_DEFS['gems-ex'].cards)).toEqual(['wide', 'wide']);
  });
});
