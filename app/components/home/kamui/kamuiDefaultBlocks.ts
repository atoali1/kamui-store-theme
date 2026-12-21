/**
 * The built-in Kamui homepage, expressed as Theme Editor blocks.
 *
 * It is rendered through the engine's own block list (`Home.Component`) whenever
 * the store has no blocks of its own, so the default homepage and a merchant's
 * edited homepage share exactly the same block components. Each entry is the
 * `data` a block would receive from the editor; every field left out falls back
 * to the block's built-in Kamui artwork and wording.
 *
 * Keep in step with the default `layout` in `twilight.preview.json`.
 */
import type { HomeLoaderData } from '@salla.sa/twilight-theme-engine/routes/home';

export interface KamuiDefaultBlock {
  path: string;
  [field: string]: unknown;
}

export const KAMUI_DEFAULT_BLOCKS: KamuiDefaultBlock[] = [
  // 1. Panoramic main hero banner ("تصفح الحسابات" gradient CTA)
  { path: 'kamui-hero-banner', enable_animation: true },
  // 2. Gems stage: Android & iPhone gem cards
  { path: 'kamui-section-stage', preset: 'gems', enable_animation: true },
  // 3. Latest accounts carousel
  { path: 'kamui-product-rail', source: 'latest', limit: 8, view_all_url: '/products' },
  // 4. EX character gallery: manual, no autoplay, no loop, newest → oldest
  { path: 'kamui-ex-carousel', order: 'newest' },
  // 5. EX tiers stage: 1-10 / 11-20 / 21+ cards
  { path: 'kamui-section-stage', preset: 'ex-tiers', enable_animation: true },
  // 6. Featured accounts carousel
  {
    path: 'kamui-product-rail',
    source: 'selected',
    title: { ar: 'حسابات مميزة', en: 'Featured Accounts' },
    limit: 8,
    view_all_url: '/products?exTier=11-20',
  },
  // 7. Gems + EX stage
  { path: 'kamui-section-stage', preset: 'gems-ex', enable_animation: true },
  // 8. Offers carousel
  {
    path: 'kamui-product-rail',
    source: 'offers',
    title: { ar: 'العروض والخصومات', en: 'Special Offers' },
    limit: 8,
    view_all_url: '/products?offers=1',
  },
];

type HomeBlocks = HomeLoaderData['components'];

/**
 * Picks the block list the home route renders. The store's Theme Editor blocks
 * win whenever they include a Kamui block, and in production whenever there are
 * any. Otherwise (an empty store, or the local demo store's legacy Raed blocks)
 * the built-in Kamui homepage is used — as blocks too, so the local editor's
 * layout (`twilight.preview.json`) can still replace it in the preview.
 */
export function pickHomeBlocks(
  components: HomeBlocks | undefined,
  isDev: boolean
): { blocks: HomeBlocks; fromStore: boolean } {
  const list = Array.isArray(components) ? components : [];
  const hasKamuiBlocks = list.some(
    (c) => typeof c?.path === 'string' && c.path.includes('kamui-')
  );
  if (hasKamuiBlocks || (!isDev && list.length > 0)) return { blocks: list, fromStore: true };
  return { blocks: KAMUI_DEFAULT_BLOCKS as unknown as HomeBlocks, fromStore: false };
}
