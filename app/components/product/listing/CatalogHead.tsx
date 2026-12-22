import type { ReactNode } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ChevronDownIcon, FilterHorizontalIcon } from '../../icons';

export type CatalogView = 'grid' | 'list';

/** The card at the top of a product list: picture, name, tools and the merchant's description. */
export function CatalogHead({
  title,
  word,
  picture,
  description,
  children,
}: {
  title: string;
  /** The searched words, marked inside the title. */
  word?: string;
  picture?: string | null;
  /** HTML from the merchant's editor. */
  description?: string | null;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const at = word ? title.lastIndexOf(word) : -1;

  return (
    <header className="kamui-catalog-head">
      {picture && (
        <img className="kamui-catalog-head__picture" src={picture} alt="" width={76} height={76} />
      )}
      <div className="kamui-catalog-head__text">
        <span className="kamui-catalog-head__badge">
          {t('kamui.listing.badge', 'Kamui Store catalog')}
        </span>
        <h1 className="kamui-catalog-head__title" id="page-main-title">
          {word && at >= 0 ? (
            <>
              {title.slice(0, at)}
              <span>{word}</span>
              {title.slice(at + word.length)}
            </>
          ) : (
            title
          )}
        </h1>
      </div>
      {children}
      {description && (
        <div
          className="kamui-catalog-head__about"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
    </header>
  );
}

const GRID_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="3" width="8" height="8" rx="2" />
    <rect x="3" y="13" width="8" height="8" rx="2" />
    <rect x="13" y="13" width="8" height="8" rx="2" />
  </svg>
);

const LIST_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="14" y="4" width="7" height="7" rx="2" />
    <rect x="14" y="13" width="7" height="7" rx="2" />
    <rect x="3" y="6" width="9" height="3" rx="1.5" />
    <rect x="3" y="15" width="9" height="3" rx="1.5" />
  </svg>
);

/** Filters, sorting and grid / list. */
export function CatalogTools({
  hasFilters,
  filterCount,
  filtersHidden,
  onOpenFilters,
  onToggleFilters,
  minimal,
  sort,
  sorts,
  sortPlaceholder,
  onSort,
  view,
  onView,
}: {
  hasFilters: boolean;
  filterCount: number;
  filtersHidden: boolean;
  onOpenFilters: () => void;
  onToggleFilters: () => void;
  /** The merchant hid the toolbar: only the phone's way to the filters is left. */
  minimal: boolean;
  /** `''` = none of `sorts` is chosen (search starts by relevance). */
  sort: string;
  sorts: { id: string; name: string }[];
  /** The `''` choice, when the visitor can go back to it. */
  sortPlaceholder?: string;
  onSort: (sort: string) => void;
  view: CatalogView;
  onView: (view: CatalogView) => void;
}) {
  const { t } = useTranslation();
  const sortLabel = t('pages.categories.sorting', 'Sort By');
  if (minimal && !hasFilters) return null;

  return (
    <div className="kamui-catalog-tools">
      {hasFilters && (
        <button
          type="button"
          className="kamui-filter-open"
          aria-label={`${t('kamui.listing.filter_products', 'Filter products')}${filterCount ? ` (${filterCount})` : ''}`}
          onClick={onOpenFilters}
        >
          <FilterHorizontalIcon aria-hidden="true" />
          <span>{t('kamui.listing.filter', 'Filter')}</span>
          {filterCount > 0 && <b>{filterCount}</b>}
        </button>
      )}

      {hasFilters && !minimal && (
        <button
          type="button"
          className="kamui-filter-toggle"
          aria-expanded={!filtersHidden}
          onClick={onToggleFilters}
        >
          <FilterHorizontalIcon aria-hidden="true" />
          {filtersHidden
            ? t('blocks.catalog.show_filters', 'Show filters')
            : t('blocks.catalog.hide_filters', 'Hide filters')}
        </button>
      )}

      {!minimal && sorts.length > 0 && (
        <label className={`kamui-sort${sort && sort !== 'ourSuggest' ? ' is-changed' : ''}`}>
          <span className="kamui-sort__label">{sortLabel}</span>
          <span className="kamui-sort__box">
            <select
              className="kamui-sort__select"
              aria-label={sortLabel}
              value={sort}
              onChange={(event) => onSort(event.target.value)}
            >
              {sortPlaceholder ? (
                <option value="">{sortPlaceholder}</option>
              ) : (
                sort === '' && (
                  <option value="" disabled hidden>
                    {sortLabel}
                  </option>
                )
              )}
              {sorts.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="kamui-sort__chevron" aria-hidden="true" />
            <svg className="kamui-sort__arrows" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" />
            </svg>
          </span>
        </label>
      )}

      {!minimal && (
        <div className="kamui-view" role="group" aria-label={t('blocks.catalog.view', 'View')}>
          <button
            type="button"
            aria-pressed={view === 'grid'}
            aria-label={t('blocks.catalog.view_grid', 'Grid view')}
            onClick={() => onView('grid')}
          >
            {GRID_ICON}
          </button>
          <button
            type="button"
            className="kamui-view__list"
            aria-pressed={view === 'list'}
            aria-label={t('blocks.catalog.view_list', 'List view')}
            onClick={() => onView('list')}
          >
            {LIST_ICON}
          </button>
        </div>
      )}
    </div>
  );
}
