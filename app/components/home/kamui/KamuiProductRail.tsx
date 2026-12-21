import { useRef, useState, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ProductsListSkeleton } from '@salla.sa/twilight-components-react';
import { useInteractiveCarousel } from '../../../hooks/useInteractiveCarousel';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { useMotionIntensity, useSpecularLight } from '../../../hooks/useMotionSystem';
import { flyProductToCart } from '../../../lib/motion/flyToCart';
import { KamuiQuickPeekModal } from '../../common/KamuiQuickPeekModal';
import { ProductCard } from '../../product';
import { getKamuiProductThumb, KAMUI_ICONS } from './kamuiAssets';
import { getKamuiRailProducts, type KamuiDevFixtureProduct } from './kamuiDevFixtures';
import {
  readBool,
  readChoice,
  readIds,
  readNumber,
  readText,
  readUrl,
} from '../../../lib/theme/settingsValue';
import { carouselSizing } from './kamuiBlockOptions';
import { useKamuiProductSettings } from '../../../hooks/useKamuiProductSettings';
import { cardAttrs } from '../../../lib/theme/kamuiProductSettings';

export interface KamuiProductRailProps {
  title: string;
  source: ProductsListSource;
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

function KamuiDevProductCard({
  item,
  isDark,
  onQuickPeek,
}: {
  item: KamuiDevFixtureProduct;
  isDark: boolean;
  onQuickPeek: (product: KamuiDevFixtureProduct) => void;
}) {
  const intensity = useMotionIntensity();
  const handleSpecular = useSpecularLight(intensity);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);
  const thumbSrc = getKamuiProductThumb(item.image, isDark);

  const handleAdd = () => {
    flyProductToCart(mediaRef.current, thumbSrc, intensity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article
      className="kamui-dev-card kamui-specular"
      onPointerMove={handleSpecular}
    >
      <div
        ref={mediaRef}
        className="kamui-dev-card__media"
        style={{ viewTransitionName: `kamui-prod-${item.id}` } as React.CSSProperties}
      >
        <Link to={item.url} className="kamui-dev-card__media-link" aria-label={item.name}>
          {item.badge && <span className="kamui-dev-card__badge">{item.badge}</span>}
          <span className="kamui-dev-card__os-tag kamui-dev-card__os">
            {item.specs.os === 'android' ? 'Android' : 'iOS'}
          </span>
          <img
            src={thumbSrc}
            alt={item.name}
            className="kamui-dev-card__img"
            loading="lazy"
            decoding="async"
            draggable={false}
            width={400}
            height={400}
          />
        </Link>
        <button
          type="button"
          className="kamui-quickpeek-trigger"
          aria-label={`نظرة سريعة على ${item.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onQuickPeek(item);
          }}
        >
          نظرة سريعة
        </button>
      </div>

      <div className="kamui-dev-card__body">
        <Link to={item.url} className="kamui-dev-card__title">
          {item.name}
        </Link>

        <div className="kamui-card-specs kamui-dev-card__specs">
          <span className="inline-flex items-center gap-1">
            <img
              src={KAMUI_ICONS.diamond}
              className="kamui-spec-chip__icon"
              alt=""
              width={14}
              height={14}
            />
            {item.specs.diamonds.toLocaleString('ar-SA')}
          </span>
          <span className="inline-flex items-center gap-1">
            <img
              src={KAMUI_ICONS.fragment}
              className="kamui-spec-chip__icon"
              alt=""
              width={14}
              height={14}
            />
            {item.specs.fragments.toLocaleString('ar-SA')}
          </span>
          {item.specs.exCount > 0 && (
            <span>
              <bdi dir="ltr">EX {item.specs.exCount}</bdi>
            </span>
          )}
        </div>

        <div className="kamui-dev-card__price-row">
          <span className="kamui-dev-card__price">
            {item.price.toLocaleString('ar-SA')} <span className="kamui-dev-card__currency">ر.س</span>
          </span>
          {item.regularPrice && (
            <span className="kamui-dev-card__old-price">
              {item.regularPrice.toLocaleString('ar-SA')} ر.س
            </span>
          )}
        </div>

        <div className="kamui-dev-card__footer">
          <button
            type="button"
            disabled={item.availability === 'out_of_stock'}
            className={`kamui-dev-card__btn kamui-morph-btn${added ? ' is-added' : ''}${
              item.availability === 'out_of_stock' ? ' is-disabled' : ''
            }`}
            onClick={handleAdd}
          >
            {item.availability === 'out_of_stock'
              ? 'نفذت الكمية'
              : added
                ? 'تمت الإضافة ✓'
                : 'أضف إلى السلة'}
          </button>
          <button
            type="button"
            className={`kamui-dev-card__wish kamui-heart-btn${liked ? ' is-liked' : ''}`}
            aria-label="المفضلة"
            aria-pressed={liked}
            onClick={() => setLiked((v) => !v)}
          >
            <svg viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Interactive physics-based horizontal product carousel with parabolic Fly-to-Cart,
 * Quick-Peek Inspector (Signature Interaction #2), specular lighting, and shared-element hooks.
 */
export function KamuiProductRail({
  title,
  source,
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
  const { isDark } = useKamuiTheme();
  const [peekProduct, setPeekProduct] = useState<KamuiDevFixtureProduct | null>(null);
  const { card, price } = useKamuiProductSettings();
  const hasIds = !!sourceValue?.length;

  // Local dev has no store API: the built-in fixtures stand in for the sources that
  // need no ids. A rail pointed at real categories/products always asks the API.
  const isDevFixture =
    import.meta.env.DEV &&
    (source === 'latest' || source === 'offers' || (source === 'selected' && !hasIds));

  const {
    data: result,
    isSuccess,
    isError,
  } = useQuery({
    ...product.queries.list({ source, perPage: limit, ...(hasIds ? { sourceValue } : {}) }),
    enabled: !isDevFixture && (!needsIds(source) || hasIds),
  });

  const { trackRef, isDragging, canPrev, canNext, prev, next, progress } = useInteractiveCarousel({
    infinite: false,
    autoPlaySpeed: 0,
  });

  const devItems = isDevFixture
    ? getKamuiRailProducts(source as 'latest' | 'selected' | 'offers').slice(0, limit)
    : null;
  const prodItems = !isDevFixture ? result?.items?.slice(0, limit) : null;

  if (!isDevFixture && needsIds(source) && !hasIds) return null;
  if (!isDevFixture && (isError || (isSuccess && (!prodItems || prodItems.length === 0)))) {
    return null;
  }

  const sizing = carouselSizing(sizingData);
  // The dev preview cards are not `ProductCard`, so they take the product-card
  // settings from the rail itself (in production `ProductCard` applies them).
  const { style: cardStyle, ...cardData } = isDevFixture
    ? cardAttrs(card, price)
    : ({} as ReturnType<typeof cardAttrs>);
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
      data-reveal="rail"
      {...cardData}
      {...sizing.attrs}
      style={{ ...cardStyle, ...(sizing.style as CSSProperties) }}
    >
      <div className="kamui-rail__head">
        <div className="kamui-rail__title-wrap">
          <span className="kamui-rail__accent-bar" aria-hidden="true" />
          <h2 className="kamui-rail__title">{title}</h2>
        </div>

        <div className="kamui-rail__controls">
          {viewAllUrl && (
            <Link to={viewAllUrl} className="kamui-rail__all-link">
              {viewAllLabel || 'عرض الكل'}
            </Link>
          )}
          {showArrows && (
          <button
            type="button"
            className="kamui-rail__nav-btn"
            aria-label={t('blocks.home.reviews_prev', 'السابق')}
            disabled={!canPrev}
            onClick={prev}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          )}
          {showArrows && (
          <button
            type="button"
            className="kamui-rail__nav-btn"
            aria-label={t('blocks.home.reviews_next', 'التالي')}
            disabled={!canNext}
            onClick={next}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          )}
        </div>
      </div>

      {!isDevFixture && !prodItems ? (
        <ProductsListSkeleton count={3} />
      ) : (
        <div
          ref={trackRef}
          className={`kamui-rail__track kamui-physics-track${isDragging ? ' is-dragging' : ''}`}
        >
          {devItems
            ? devItems.map((item) => (
                <div key={item.id} className="kamui-rail__slide">
                  <KamuiDevProductCard item={item} isDark={isDark} onQuickPeek={setPeekProduct} />
                </div>
              ))
            : prodItems?.map((item, idx) => (
                <div key={item.id} className="kamui-rail__slide">
                  <ProductCard product={item} layout="vertical" imagePriority={idx < 2} />
                </div>
              ))}
        </div>
      )}

      {showProgress && (canPrev || canNext) && (
        <div className="kamui-rail__progress" aria-hidden="true">
          <div
            className="kamui-rail__progress-fill"
            style={{ inlineSize: `${Math.max(8, progress * 100).toFixed(2)}%` }}
          />
        </div>
      )}

      {isDevFixture && (
        <KamuiQuickPeekModal product={peekProduct} onClose={() => setPeekProduct(null)} />
      )}
    </section>
  );
}

const needsIds = (source: ProductsListSource) =>
  source === 'categories' || source === 'brands' || source === 'tags';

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

/**
 * Turns the block fields into rail props. `selected` uses the products picked in
 * the editor (without picks it keeps the store's own featured list); `categories`
 * uses the picked categories.
 */
export function resolveRailSource(data: Record<string, unknown> | undefined): {
  source: KamuiRailSource;
  sourceValue?: number[];
} {
  const source = readChoice(data?.source, KAMUI_RAIL_SOURCES, 'latest');
  if (source === 'categories') return { source, sourceValue: readIds(data?.categories) };
  if (source === 'selected') {
    const ids = readIds(data?.products);
    return ids.length ? { source, sourceValue: ids } : { source };
  }
  return { source };
}

/** Home block `kamui-product-rail`: a configurable Kamui product carousel. */
export function KamuiProductRailBlock({ data }: { data?: Record<string, unknown> }) {
  const { locale } = useTranslation();
  const isEn = locale === 'en';
  const { source, sourceValue } = resolveRailSource(data);
  const showViewAll = readBool(data?.show_view_all, true);
  const viewAllUrl = showViewAll ? readUrl(data?.view_all_url, '/products') : undefined;
  return (
    <KamuiProductRail
      id={readText(data?.anchor_id, '') || undefined}
      title={readText(data?.title, isEn ? 'Latest Accounts' : 'أحدث الحسابات', locale)}
      source={source}
      sourceValue={sourceValue}
      limit={readNumber(data?.limit, 8, 1, 30)}
      viewAllUrl={viewAllUrl}
      viewAllLabel={readText(data?.view_all_label, isEn ? 'View All' : 'عرض الكل', locale)}
      showArrows={readBool(data?.show_arrows, true)}
      showProgress={readBool(data?.show_progress, false)}
      sizingData={data}
    />
  );
}
