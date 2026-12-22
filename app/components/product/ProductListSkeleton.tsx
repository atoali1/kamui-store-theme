import { useLocation } from '@salla.sa/twilight-theme-engine/providers';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import { listingAttrs } from '../../lib/theme/kamuiProductSettings';
import { CardSkeletons } from './listing/CardSkeleton';
import { ExPicker } from './listing/ExPicker';
import { categoryIdOf, hasExPicker } from './listing/listingData';

/**
 * `pendingComponent` for the product-listing / offers routes.
 *
 * Without one, TanStack Router blanks the whole route match on every
 * search-param-driven reload (a sort change), since a route with no
 * `pendingComponent` renders `null` while its loader re-runs.
 *
 * Built from the page's own boxes (`ProductListPage.tsx`), so nothing moves when the products
 * arrive. The character strip needs no data: it is the real one.
 */
export function ProductListSkeleton({ hideFilters = false }: { hideFilters?: boolean }) {
  const store = useStore();
  const { listing } = useKamuiProductSettings();
  const { pathname, searchStr } = useLocation();
  const query = new URLSearchParams(searchStr).get('q') ?? '';
  const isSide = listing.filterStyle === 'side';
  const withFilters = !hideFilters && (isSide || !!store?.settings?.product?.filters);

  return (
    <div
      className={`kamui-listing kamui-container${withFilters ? ' is-filterable has-filter-column' : ''}`}
      aria-busy="true"
      {...listingAttrs(listing)}
    >
      {listing.showBreadcrumbs && (
        <nav className="breadcrumbs w-full py-5" aria-hidden="true">
          <ol className="s-breadcrumb-wrapper">
            <li className="kamui-sk" style={{ width: '11rem', marginBlock: '0.15rem' }} />
          </ol>
        </nav>
      )}

      <div className="kamui-catalog-head is-loading" aria-hidden="true">
        <span className="kamui-sk" style={{ width: '12rem', height: '1.5rem' }} />
      </div>

      {!isSide && listing.showExPicker && hasExPicker(categoryIdOf(pathname)) && (
        <ExPicker query={query} />
      )}

      <div className="kamui-listing__body">
        {withFilters && <div className="kamui-filters kamui-filters--loading" aria-hidden="true" />}
        <div className="kamui-listing__main">
          <CardSkeletons />
        </div>
      </div>
    </div>
  );
}
