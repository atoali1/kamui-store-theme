import type { CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useInteractiveCarousel } from '../../../hooks/useInteractiveCarousel';
import { ProductCard } from '../../product';
import {
  readBool,
  readChoice,
  readIds,
  readNumber,
  readText,
  readUrl,
} from '../../../lib/theme/settingsValue';
import { CarouselArrow } from './CarouselArrow';
import { KAMUI_LINKS } from './kamuiAssets';
import { carouselSizing } from './kamuiBlockOptions';

export interface KamuiProductRailProps {
  title: string;
  source: ProductsListSource;
  /** Asked when `source` answers with no products (no ids needed). */
  fallbackSource?: ProductsListSource;
  limit?: number;
  viewAllUrl?: string;
  viewAllLabel?: string;
  /** Ids the source reads (category ids for `categories`, product ids for `selected`). */
  sourceValue?: number[];
  showArrows?: boolean;
  showProgress?: boolean;
  /** Raw block data, for the carousel sizing fields (items_* / gap / item_ratio). */
  sizingData?: Record<string, unknown>;
  /** Optional DOM id (anchor) for the section. */
  id?: string;
}

/**
 * Kamui product carousel: Salla products only, on a manual (never looping) track.
 *
 * `fallbackSource` is asked when the first source answers with no products, so a rail
 * such as "latest" still shows something real; when both are empty the rail hides itself.
 */
export function KamuiProductRail({
  title,
  source,
  fallbackSource,
  limit = 10,
  viewAllUrl,
  viewAllLabel,
  sourceValue,
  showArrows = true,
  showProgress = false,
  sizingData,
  id,
}: KamuiProductRailProps) {
  const { t } = useTranslation();
  const hasIds = !!sourceValue?.length;
  const canAsk = !needsIds(source) || hasIds;

  const first = useQuery({
    ...product.queries.list({ source, perPage: limit, ...(hasIds ? { sourceValue } : {}) }),
    enabled: canAsk,
  });
  const firstEmpty = !canAsk || first.isError || (first.isSuccess && !first.data?.items?.length);
  const useFallback = !!fallbackSource && fallbackSource !== source && firstEmpty;
  const second = useQuery({
    ...product.queries.list({ source: fallbackSource ?? source, perPage: limit }),
    enabled: useFallback,
  });

  const { trackRef, isDragging, canPrev, canNext, prev, next, progress } = useInteractiveCarousel({
    infinite: false,
    autoPlaySpeed: 0,
  });

  const active = useFallback ? second : first;
  const items = active.data?.items?.slice(0, limit);
  const settledEmpty = useFallback
    ? second.isError || (second.isSuccess && !items?.length)
    : firstEmpty;
  if (settledEmpty) return null;

  const sizing = carouselSizing(sizingData);
  const railClass = [
    'kamui-container kamui-rail',
    sizing.sized && 'kamui-carousel-sized',
    !showArrows && 'kamui-carousel--no-arrows',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      id={id || undefined}
      className={railClass}
      aria-label={title}
      aria-busy={!items || undefined}
      data-reveal="rail"
      {...sizing.attrs}
      style={sizing.style as CSSProperties}
    >
      <div className="kamui-rail__head">
        <div className="kamui-rail__title-wrap">
          <span className="kamui-rail__accent-bar" aria-hidden="true" />
          <h2 className="kamui-rail__title">{title}</h2>
        </div>

        <div className="kamui-rail__controls">
          {viewAllUrl && (
            <Link to={viewAllUrl} className="kamui-rail__all-link">
              {viewAllLabel || t('kamui.rail.view_all', 'View all')}
            </Link>
          )}
          {showArrows && (
            <>
              <CarouselArrow
                dir="prev"
                label={t('blocks.home.reviews_prev', 'Previous')}
                disabled={!canPrev}
                onClick={prev}
              />
              <CarouselArrow
                dir="next"
                label={t('blocks.home.reviews_next', 'Next')}
                disabled={!canNext}
                onClick={next}
              />
            </>
          )}
        </div>
      </div>

      <div
        ref={trackRef}
        className={`kamui-rail__track kamui-physics-track${isDragging ? ' is-dragging' : ''}`}
      >
        {items
          ? items.map((item, idx) => (
              <div key={item.id} className="kamui-rail__slide">
                <ProductCard product={item} layout="vertical" imagePriority={idx < 2} />
              </div>
            ))
          : SKELETON_SLIDES.map((key) => (
              <div key={key} className="kamui-rail__slide" aria-hidden="true">
                <div className="kamui-rail__skeleton">
                  <span className="kamui-rail__sk-img" />
                  <span className="kamui-rail__sk-line" />
                  <span className="kamui-rail__sk-line kamui-rail__sk-line--short" />
                  <span className="kamui-rail__sk-btn" />
                </div>
              </div>
            ))}
      </div>

      {showProgress && (canPrev || canNext) && (
        <div className="kamui-rail__progress" aria-hidden="true">
          <div
            className="kamui-rail__progress-fill"
            style={{ inlineSize: `${Math.max(8, progress * 100).toFixed(2)}%` }}
          />
        </div>
      )}
    </section>
  );
}

/** Placeholder cards that hold the rail's height until the products answer. */
const SKELETON_SLIDES = ['a', 'b', 'c', 'd', 'e'] as const;

const needsIds = (source: ProductsListSource) =>
  source === 'categories' || source === 'brands' || source === 'tags' || source === 'selected';

/** Product sources offered in the Theme Editor (`kamui-product-rail` → `source`). */
export const KAMUI_RAIL_SOURCES = [
  'latest',
  'offers',
  'selected',
  'categories',
  'best_selling',
  'top-rated',
] as const;
export type KamuiRailSource = (typeof KAMUI_RAIL_SOURCES)[number];

/** Locale key of each source's default title. */
const RAIL_TITLE_KEYS: Record<KamuiRailSource, string> = {
  latest: 'kamui.rail.latest',
  offers: 'kamui.rail.offers',
  selected: 'kamui.rail.featured',
  categories: 'kamui.rail.featured',
  best_selling: 'kamui.rail.best_selling',
  'top-rated': 'kamui.rail.top_rated',
};

export interface ResolvedRailSource {
  source: ProductsListSource;
  sourceValue?: number[];
  fallbackSource?: ProductsListSource;
}

/**
 * Turns the block fields into rail props. `selected` shows the products picked in the
 * editor, or the best sellers while none are picked; every rail that may be empty falls
 * back to the store's offers, except a category rail (it only ever shows its category).
 */
export function resolveRailSource(data: Record<string, unknown> | undefined): ResolvedRailSource {
  const source = readChoice(data?.source, KAMUI_RAIL_SOURCES, 'latest');
  if (source === 'offers') return { source };
  if (source === 'categories') return { source, sourceValue: readIds(data?.categories) };
  if (source === 'selected') {
    const ids = readIds(data?.products);
    if (ids.length) return { source, sourceValue: ids };
    return { source: 'sales', fallbackSource: 'offers' };
  }
  return { source, fallbackSource: 'offers' };
}

/** Home block `kamui-product-rail`: a configurable Kamui product carousel. */
export function KamuiProductRailBlock({ data }: { data?: Record<string, unknown> }) {
  const { t, locale } = useTranslation();
  const source = readChoice(data?.source, KAMUI_RAIL_SOURCES, 'latest');
  return (
    <KamuiProductRail
      {...resolveRailSource(data)}
      id={readText(data?.anchor_id, '') || undefined}
      title={readText(data?.title, t(RAIL_TITLE_KEYS[source]), locale)}
      limit={readNumber(data?.limit, 10, 1, 30)}
      viewAllUrl={readBool(data?.show_view_all, true) ? readUrl(data?.view_all_url, KAMUI_LINKS.offers) : undefined}
      viewAllLabel={readText(data?.view_all_label, t('kamui.rail.view_all', 'View all'), locale)}
      showArrows={readBool(data?.show_arrows, true)}
      showProgress={readBool(data?.show_progress, false)}
      sizingData={data}
    />
  );
}
