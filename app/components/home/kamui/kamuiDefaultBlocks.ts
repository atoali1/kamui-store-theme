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
import { KAMUI_LINKS } from './kamuiAssets';

export interface KamuiDefaultBlock {
  path: string;
  [field: string]: unknown;
}

export const KAMUI_DEFAULT_BLOCKS: KamuiDefaultBlock[] = [
  { path: 'kamui-hero-banner' },
  // Gems: Android and iPhone cards
  { path: 'kamui-section-stage', preset: 'gems' },
  { path: 'kamui-product-rail', source: 'latest' },
  // The 38 EX characters, newest to oldest
  { path: 'kamui-ex-carousel', order: 'newest' },
  // EX tiers: 1-10, 11-20 and 21+ cards
  { path: 'kamui-section-stage', preset: 'ex-tiers' },
  { path: 'kamui-product-rail', source: 'selected', view_all_url: KAMUI_LINKS.exAll },
  // Gems + EX: Android and iPhone cards
  { path: 'kamui-section-stage', preset: 'gems-ex' },
  { path: 'kamui-product-rail', source: 'offers' },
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
