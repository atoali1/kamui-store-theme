import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useNavigate, useLocation } from '@salla.sa/twilight-theme-engine/providers';
import { sortOptions, onSallaEvent } from '@salla.sa/twilight-theme-engine/utils';
import { Breadcrumb, Image, RenderWhenVisible } from '@salla.sa/twilight-theme-engine/common';
import {
  ItemsList,
  ReviewItemSkeleton,
  type ItemsLoaderFn,
} from '@salla.sa/twilight-components-react';
import { Testimonials, useReorderButtons } from '@salla.sa/twilight-theme-engine/home';
import { product, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import type { ProductListFilters } from '@salla.sa/twilight-theme-engine/api/product';
import { useAppliedFilters } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ProductCard } from './ProductCard';
import { BlockHookSlot } from '../common';
import { useProductCardLayout } from '../../hooks/useProductCardLayout';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import { listingAttrs } from '../../lib/theme/kamuiProductSettings';
import { dispatchProductsFetched } from '../../lib/productsFetched';
import { CardSkeleton, CardSkeletons } from './listing/CardSkeleton';
import { CatalogHead, CatalogTools, type CatalogView } from './listing/CatalogHead';
import { CatalogMessage } from './listing/CatalogMessage';
import { ExPicker } from './listing/ExPicker';
import { AccountFilterFields } from './listing/AccountFilterFields';
import {
  describeAccountFilter,
  NO_FILTER,
  osOfCategory,
  withoutChoice,
} from './listing/accountFilter';
import {
  AppliedFilters,
  FilterPanel,
  SallaFilterFields,
  type SallaFiltersElement,
} from './listing/FilterPanel';
import { hasExPicker, listAppliedFilters, type AppliedFilter } from './listing/listingData';
import { useAccountFilter } from './listing/useAccountFilter';

/** Salla can sort these two kinds of list only. */
const SORTABLE = ['categories', 'search'];

/** Displayed card width: four columns on desktop, three on tablets, two on phones. */
const CARD_SIZES = '(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw';

/** localStorage-backed toolbar preference, read after mount to avoid SSR mismatch. */
function usePref<T extends string>(
  key: string,
  values: readonly T[],
  initial: T
): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key) as T | null;
      // This fills the hook's own state from localStorage; no parent is
      // involved: see .react-doctor/false-positives.md.
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
      // A new key (or default) with nothing stored goes back to the default.
      setValue(stored && values.includes(stored) ? stored : initial);
    } catch {
      setValue(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, initial]);
  const set = useCallback(
    (v: T) => {
      setValue(v);
      try {
        window.localStorage.setItem(key, v);
      } catch {
        /* private mode */
      }
    },
    [key]
  );
  return [value, set];
}

/** `ItemsList`'s `loader` for "show more". The route already loaded the first page, so this
 * fetches the following ones from `pagination.next`, which `parseNextPageToken` reads as either
 * a bare cursor token or (sources without true cursor pagination, e.g. `offers`) a full
 * next-page URL. */
function useCatalogLoader(
  source: ProductListLoaderData['source'],
  selectedSort: string,
  next: string | null | undefined,
  filters: ProductListFilters | null
): ItemsLoaderFn<Product> {
  const { t } = useTranslation();
  const nextCursorRef = useRef<string | null>(next ?? null);
  useEffect(() => {
    nextCursorRef.current = next ?? null;
  }, [next]);

  return useCallback(async () => {
    const { cursor, page } = parseNextPageToken(nextCursorRef.current);
    const result = await product
      .list({
        source: source.type,
        sourceValue: source.value,
        ...(cursor && { cursor }),
        ...(page !== undefined && { page }),
        sort: selectedSort,
        ...(filters && { filterable: true, filters }),
      })
      .catch(() => {
        // The list prints this message; the request's own one is technical.
        throw new Error(t('kamui.listing.error_title', 'The products could not be loaded'));
      });
    nextCursorRef.current = result.next;
    dispatchProductsFetched(result, source);
    return result;
  }, [source, selectedSort, filters, t]);
}

/** What the page shows of a category or a brand. A tag has a name only. */
interface ListEntity {
  image?: string | null;
  logo?: string | null;
  banner?: string | null;
  description?: string | null;
}

/** The store-reviews block below the listing — categories only, and only when
 * the merchant has enabled it. */
function CategoryTestimonials({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    // `estimatedHeight="0"`: `RenderWhenVisible` hard-codes `min-height` on
    // its wrapper and never clears it, so an empty `salla-reviews` (no
    // category reviews) reserves 400px. It's collapsed by CSS when empty.
    <RenderWhenVisible estimatedHeight="0px" placeholder={<ReviewItemSkeleton />}>
      <Testimonials data={{}} />
    </RenderWhenVisible>
  );
}

/**
 * Theme fork of the engine `ProductListPage`, registered as `product:list-page`
 * in `app/router.tsx` for every product listing.
 *
 * Same data flow as upstream, in the Kamui look (`06-kamui/listing.scss`): a header card with
 * the tools, the filters, and "show more" instead of endless scrolling, so the footer stays in
 * reach. `kamui_listing_filter_style` picks the filters: the Kamui column beside the list
 * (`side`), or the strip of EX characters with Salla's own filters (`strip`). View and filter
 * column choices persist in `localStorage`. Upgrade notes: `FORKS.md`.
 */
export function ProductListPage({
  page,
  source,
  query,
  products,
  pagination,
  filters,
}: ProductListLoaderData) {
  const { t } = useTranslation();
  const store = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const selectedSort = query.sort;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef<SallaFiltersElement>(null);
  // The merchant's card layout picks the view until the visitor switches it.
  // The visitor's choice is kept per layout, so changing the setting applies
  // again, also live in the theme editor.
  const cardLayout = useProductCardLayout();
  const { listing } = useKamuiProductSettings();
  const defaultView: CatalogView = cardLayout === 'horizontal' ? 'list' : 'grid';
  const [storedView, setView] = usePref<CatalogView>(
    `catalog-view-${cardLayout}`,
    ['grid', 'list'],
    defaultView
  );
  const [storedFiltersHidden, setFiltersHidden] = usePref<'0' | '1'>(
    'catalog-filters-hidden',
    ['0', '1'],
    '0'
  );
  // With the toolbar hidden (`kamui_listing_show_toolbar`) the visitor can't
  // switch the view or collapse the filters, so the merchant's defaults apply.
  const view = listing.showToolbar ? storedView : defaultView;
  const filtersHidden = listing.showToolbar && storedFiltersHidden === '1';
  const isRows = view === 'list';

  const isReorder = source.type === 'reorder';
  const hasAccountFilter = listing.filterStyle === 'side' && !isReorder;
  const hasSallaFilters = !!(
    !hasAccountFilter &&
    query.filters &&
    store?.settings?.product?.filters &&
    filters?.length
  );
  const hasFilters = hasAccountFilter || hasSallaFilters;

  // The selection made in `<salla-filters>` — re-queries the list (the route's
  // loader output was fetched without it).
  const {
    filters: appliedFilters,
    page: filteredPage,
    lastPage,
    status: filterStatus,
    retry: retryFilters,
  } = useAppliedFilters(source, selectedSort, hasSallaFilters);
  const account = useAccountFilter({
    enabled: hasAccountFilter,
    source,
    sort: selectedSort,
    products,
    next: pagination?.next,
  });
  // While a new selection loads, the previous page stays up (dimmed, `aria-busy`); if the
  // request fails nothing stale passes for the new selection. "Show more" is only live for
  // the loader's own page or a fully loaded filtered one.
  const shownPage = filterStatus === 'ready' ? filteredPage : lastPage;
  const shownProducts = account.active
    ? account.items
    : filterStatus === 'error'
      ? []
      : filterStatus === 'idle'
        ? products
        : (shownPage?.items ?? products);
  const shownNext = account.active
    ? null
    : filterStatus === 'idle'
      ? pagination?.next
      : filterStatus === 'ready'
        ? filteredPage?.next
        : null;
  const filteredKey = account.active
    ? `account${JSON.stringify(account.filter)}${account.items.length}`
    : filterStatus === 'idle'
      ? ''
      : `${filterStatus}${filterStatus === 'ready' ? JSON.stringify(appliedFilters) : ''}`;

  const isBrand = source.type === 'brands';
  const isSearch = source.type === 'search';
  useReorderButtons(isReorder);

  const entity = source.entity as ListEntity | undefined;
  const categoryId = source.type === 'categories' ? source.value : undefined;
  const chips = useMemo(
    () =>
      hasAccountFilter
        ? describeAccountFilter(account.filter, t)
        : listAppliedFilters(filters, appliedFilters, categoryId),
    [hasAccountFilter, account.filter, t, filters, appliedFilters, categoryId]
  );
  const removeFilter = (item: AppliedFilter) => {
    if (hasAccountFilter) {
      account.setFilter(withoutChoice(account.filter, item.ref.key));
      return;
    }
    // Removing the last one the plain way leaves it in the address.
    if (chips.length > 1) filtersRef.current?.removeFilter?.(item.ref);
    else filtersRef.current?.resetFilters?.();
  };
  const clearFilters = () => {
    if (hasAccountFilter) account.setFilter(NO_FILTER);
    else filtersRef.current?.resetFilters?.();
  };

  const enabledSorts = store?.settings?.product?.sort_options;
  const sorts = useMemo(
    () => (SORTABLE.includes(source.type) ? sortOptions(selectedSort, t, enabledSorts) : []),
    [source.type, selectedSort, t, enabledSorts]
  );

  useEffect(() => onSallaEvent('salla-filters::changed', () => setFiltersOpen(false)), []);

  const handleSort = useCallback(
    (sort: string) => {
      // `location.pathname` (not `window.location.pathname`) — the router
      // already strips the store's username/locale base off it and re-adds
      // its own when navigating, so passing the raw browser path here
      // doubles it up (`/store/ar/store/ar/...`) and 404s.
      const params = new URLSearchParams(location.searchStr);
      if (sort) params.set('sort', sort);
      else params.delete('sort');
      params.delete('page');
      const search = params.toString();
      navigate(location.pathname + (search ? `?${search}` : ''));
    },
    [navigate, location.pathname, location.searchStr]
  );

  const listKey = source.value ?? source.type;
  // The view stays out of it: switching keeps the pages already loaded.
  const resultKey = `${listKey}${filteredKey}-${selectedSort}`;
  // Merchant blocks go on category pages only, as in Twig; offers, search and brands get none.
  const blockScope = useMemo(
    () => (categoryId ? { category_id: categoryId } : undefined),
    [categoryId]
  );
  const loader = useCatalogLoader(source, selectedSort, shownNext, appliedFilters);

  const isEmpty = shownProducts.length === 0 && !shownNext;
  let message = null;
  if (account.isError) {
    message = <CatalogMessage kind="error" onAction={account.retry} />;
  } else if (filterStatus === 'error') {
    message = <CatalogMessage kind="error" onAction={retryFilters} />;
  } else if (isEmpty && account.isLoading) {
    message = <CardSkeletons row={isRows} />;
  } else if (isEmpty && (account.active || filterStatus !== 'idle')) {
    message = <CatalogMessage kind="filtered" onAction={clearFilters} />;
  } else if (isEmpty) {
    message = (
      <CatalogMessage kind={isSearch ? 'search' : 'empty'} onOffers={source.type === 'offers'} />
    );
  }

  const className = [
    'kamui-listing kamui-container',
    hasFilters && 'is-filterable',
    hasFilters && !filtersHidden && 'has-filter-column',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      key={listKey}
      className={className}
      data-source={isReorder ? 'reorder' : undefined}
      {...listingAttrs(listing)}
    >
      {listing.showBreadcrumbs && <Breadcrumb page={page} />}

      {isBrand && entity?.banner && (
        <Image
          width={1200}
          height={300}
          className="kamui-catalog-banner"
          src={entity.banner}
          alt={page.title}
          priority
        />
      )}

      <HookSlot name="product:list.start" />

      {/* App-block hook `product.index.before_products_group_with_filter` — above the listing */}
      <BlockHookSlot
        name="product.index.before_products_group_with_filter"
        wrapper="s-before-products-list"
        className="!mt-0"
        scope={blockScope}
      />

      <CatalogHead
        title={page.title}
        word={isSearch ? source.value : undefined}
        picture={isBrand ? entity?.logo : entity?.image}
        description={entity?.description}
      >
        <CatalogTools
          hasFilters={hasFilters}
          filterCount={chips.length}
          filtersHidden={filtersHidden}
          onOpenFilters={() => setFiltersOpen(true)}
          onToggleFilters={() => setFiltersHidden(filtersHidden ? '0' : '1')}
          minimal={!listing.showToolbar}
          sort={sorts.some((option) => option.is_selected) ? selectedSort : ''}
          sorts={sorts}
          sortPlaceholder={
            isSearch ? t('kamui.listing.sort_relevance', 'Most relevant') : undefined
          }
          onSort={handleSort}
          view={view}
          onView={setView}
        />
      </CatalogHead>

      {!hasAccountFilter && listing.showExPicker && !isReorder && hasExPicker(categoryId) && (
        <ExPicker query={isSearch ? source.value : undefined} />
      )}

      <div className="kamui-listing__body">
        {hasFilters && (
          <FilterPanel
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            onReset={account.active ? clearFilters : undefined}
            footer={
              hasAccountFilter && (
                <button
                  type="button"
                  className="kamui-listing__btn is-main"
                  onClick={() => setFiltersOpen(false)}
                >
                  {t('kamui.filter.show_results')}
                  {account.active && !account.isLoading && ` (${account.items.length})`}
                </button>
              )
            }
          >
            {hasAccountFilter ? (
              <AccountFilterFields
                filter={account.filter}
                onChange={account.setFilter}
                known={account.known}
                accounts={hasExPicker(categoryId)}
                showOs={!osOfCategory(categoryId)}
                showCharacters={listing.showExPicker}
                query={isSearch ? source.value : undefined}
              />
            ) : (
              <SallaFilterFields filters={filters ?? []} elementRef={filtersRef} />
            )}
          </FilterPanel>
        )}

        <div className="kamui-listing__main">
          {(account.active || filterStatus !== 'idle') && (
            <AppliedFilters items={chips} onRemove={removeFilter} onClear={clearFilters} />
          )}

          <HookSlot name="product:list.items.start" />
          {/* legacy name for the same point */}
          <HookSlot name="product:index.items.start" />

          <div className="kamui-listing__results" aria-busy={account.isLoading || filterStatus === 'loading'}>
            {message ?? (
              <ItemsList<Product>
                key={resultKey}
                resetKey={resultKey}
                items={shownProducts}
                loader={loader}
                mode={shownNext ? 'button' : 'static'}
                initialNextCursor={shownNext ?? null}
                pageUrl={location.pathname + location.searchStr}
                className="s-products-list"
                itemsClassName={`s-products-list-wrapper s-products-list-${isRows ? 'horizontal' : 'vertical'}-cards`}
                skeleton={<CardSkeleton row={isRows} />}
                skeletonType="item"
                skeletonCount={12}
                // A list of one page has no "end" worth announcing.
                end={shownNext ? undefined : ' '}
                t={(key, fallback) => {
                  if (key === 'common.elements.load_more') {
                    return t('kamui.listing.load_more', 'Show more');
                  }
                  if (key === 'common.elements.retry') {
                    return t('kamui.listing.retry', 'Try again');
                  }
                  return t(key, fallback || key);
                }}
              >
                {(items) =>
                  items.map((prod, idx) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      index={idx}
                      layout={isRows ? 'horizontal' : 'vertical'}
                      sizes={CARD_SIZES}
                    />
                  ))
                }
              </ItemsList>
            )}
          </div>

          {/* legacy name for the same point */}
          <HookSlot name="product:index.items.end" />
          <HookSlot name="product:list.items.end" />
        </div>
      </div>

      {/* App-block hook `product.index.after_products_group_with_filter` — below the listing */}
      <BlockHookSlot
        name="product.index.after_products_group_with_filter"
        wrapper="s-after-products-list"
        scope={blockScope}
      />

      <CategoryTestimonials
        enabled={!!categoryId && !!store?.settings?.category?.testimonial_enabled}
      />

      {/* App-block hook `product.index.after_testimonials` — after the store-reviews block */}
      <BlockHookSlot
        name="product.index.after_testimonials"
        wrapper="s-after-testimonials"
        scope={blockScope}
      />

      <HookSlot name="product:list.end" />
    </div>
  );
}
