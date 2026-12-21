import type { ComponentType } from 'react';
import { KamuiHeroBanner } from './KamuiHeroBanner';
import { KamuiExCarousel } from './KamuiExCarousel';
import { KamuiProductRailBlock } from './KamuiProductRail';
import { KamuiSectionStageBlock } from './KamuiSectionStageBlock';
import { KamuiCategoryBannerBlock } from './KamuiCategoryBanner';
import { KamuiPromoBanner } from './KamuiPromoBanner';
import { KAMUI_DEFAULT_BLOCKS } from './kamuiDefaultBlocks';

type BlockComponent = ComponentType<{ data?: Record<string, unknown> }>;

/** The Kamui home blocks by path (same keys as `registerHomeComponents` in router.tsx). */
export const KAMUI_BLOCK_COMPONENTS: Record<string, BlockComponent> = {
  'kamui-hero-banner': KamuiHeroBanner as BlockComponent,
  'kamui-section-stage': KamuiSectionStageBlock as BlockComponent,
  'kamui-category-banner': KamuiCategoryBannerBlock as BlockComponent,
  'kamui-ex-carousel': KamuiExCarousel as BlockComponent,
  'kamui-product-rail': KamuiProductRailBlock as BlockComponent,
  'kamui-promo-banner': KamuiPromoBanner as BlockComponent,
};

/**
 * The built-in Kamui homepage outside the engine's block list — used by the
 * `latest-products` fallback block (shown when a block list is empty). It renders
 * the same `KAMUI_DEFAULT_BLOCKS` the home route uses.
 */
export function KamuiDefaultHomepage() {
  return (
    <div className="kamui-home">
      {KAMUI_DEFAULT_BLOCKS.map((block, index) => {
        const Block = KAMUI_BLOCK_COMPONENTS[block.path];
        return Block ? (
          <Block key={`${block.path}-${index}`} data={{ ...block, priority: index === 0 }} />
        ) : null;
      })}
    </div>
  );
}
