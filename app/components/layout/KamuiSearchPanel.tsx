import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { CloseIcon, SearchIcon } from '../icons';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { getKamuiProductThumb, KAMUI_EX_CHARACTERS } from '../home/kamui/kamuiAssets';
import type { KamuiDevFixtureProduct } from '../home/kamui/kamuiDevFixtures';

export interface KamuiSearchPanelProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_SUGGESTIONS = [
  '5000 جوهرة',
  'غونكو',
  'جوي بوي',
  'شانكس',
  'أندرويد',
  'آيفون',
  'اكستريم',
] as const;

const EX_BY_ID = new Map(KAMUI_EX_CHARACTERS.map((char) => [char.id, char]));

function normalizeQuery(value: string): string {
  return value.trim().toLowerCase();
}

function buildSearchHaystack(product: KamuiDevFixtureProduct): string {
  const osTerms =
    product.specs.os === 'android'
      ? 'android أندرويد اندرويد'
      : 'ios iphone آيفون ايفون ابل apple';
  const catTerms =
    product.category === 'gems'
      ? 'gems جواهر الماس دايموند'
      : product.category === 'ex'
        ? 'ex extreme اكستريم إكستريم'
        : 'gems ex جواهر اكستريم إكستريم';
  const exNames = product.specs.exCharacters
    .map((id) => {
      const ch = EX_BY_ID.get(id);
      return ch ? `${ch.nameAr} ${ch.nameEn} ${ch.query}` : '';
    })
    .join(' ');

  return [
    product.name,
    product.subtitle,
    product.sku,
    product.slug,
    String(product.specs.diamonds),
    String(product.specs.exCount),
    osTerms,
    catTerms,
    exNames,
  ]
    .join(' ')
    .toLowerCase();
}

/**
 * Expandable Kamui Store search panel rendered directly below the floating header.
 * Strictly gated to development preview (`import.meta.env.DEV && import.meta.env.MODE !== 'test'`);
 * production relies purely on native `<SallaSearch />` + `/search?q=` so zero fixture data is shipped.
 */
export function KamuiSearchPanel({ open, onClose }: KamuiSearchPanelProps) {
  const isDevPreview = import.meta.env.DEV && import.meta.env.MODE !== 'test';
  const { isDark } = useKamuiTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [products, setProducts] = useState<KamuiDevFixtureProduct[] | null>(null);

  // Lazy-load dev fixtures only when panel opens in DEV mode.
  useEffect(() => {
    if (!isDevPreview || !open || products !== null) return;
    let cancelled = false;
    setIsSearching(true);
    import('../home/kamui/kamuiDevFixtures')
      .then((mod) => {
        if (cancelled) return;
        const list =
          (mod as { KAMUI_ALL_DEV_PRODUCTS?: KamuiDevFixtureProduct[] }).KAMUI_ALL_DEV_PRODUCTS ??
          [];
        setProducts(list);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isDevPreview, open, products]);

  // Focus input on open and close on Escape globally.
  useEffect(() => {
    if (!isDevPreview || !open) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onGlobalKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onGlobalKey);
    };
  }, [isDevPreview, open, onClose]);

  // Debounce search query (180ms) with skeleton feedback.
  useEffect(() => {
    if (!isDevPreview || !open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      setIsSearching(false);
      setActiveIndex(-1);
      return;
    }
    setIsSearching(true);
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
      setActiveIndex(-1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [isDevPreview, open, query]);

  const indexedProducts = useMemo(
    () =>
      (products ?? []).map((product) => ({
        product,
        haystack: buildSearchHaystack(product),
      })),
    [products]
  );

  const results = useMemo(() => {
    const q = normalizeQuery(debouncedQuery);
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return indexedProducts
      .filter(({ haystack }) => tokens.every((tok) => haystack.includes(tok)))
      .map(({ product }) => product);
  }, [debouncedQuery, indexedProducts]);

  const visibleResults = useMemo(() => results.slice(0, 6), [results]);

  if (!isDevPreview || !open) return null;

  const trimmedQuery = query.trim();
  const allResultsUrl = trimmedQuery
    ? `/search?q=${encodeURIComponent(trimmedQuery)}`
    : '/products';

  const handleInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      if (!visibleResults.length) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleResults.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      if (!visibleResults.length) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? visibleResults.length - 1 : prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && visibleResults[activeIndex]) {
        onClose();
        window.location.assign(visibleResults[activeIndex].url);
      } else if (trimmedQuery) {
        onClose();
        window.location.assign(allResultsUrl);
      }
    }
  };

  return (
    <div className="kamui-search-overlay" role="dialog" aria-modal="false" aria-label="البحث في كاموي ستور">
      <div className="kamui-search-overlay__backdrop" role="presentation" onClick={onClose} />

      <div className="kamui-search-panel">
        <div className="kamui-search-panel__bar">
          <span className="kamui-search-panel__icon" aria-hidden="true">
            <SearchIcon />
          </span>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            className="kamui-search-panel__input"
            placeholder="ابحث باسم الشخصية، عدد الجواهر، أو النظام (أندرويد / آيفون)..."
            aria-label="ابحث في الحسابات"
            aria-autocomplete="list"
            aria-controls="kamui-search-results-list"
            aria-activedescendant={
              activeIndex >= 0 && visibleResults[activeIndex]
                ? `kamui-search-opt-${visibleResults[activeIndex].id}`
                : undefined
            }
          />

          {query && (
            <button
              type="button"
              className="kamui-search-panel__clear"
              aria-label="مسح البحث"
              onClick={() => {
                setQuery('');
                setDebouncedQuery('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
            >
              مسح
            </button>
          )}

          <button
            type="button"
            className="kamui-search-panel__close"
            aria-label="إغلاق البحث"
            onClick={onClose}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>

        {/* Quick suggestions when idle */}
        {!trimmedQuery && (
          <div className="kamui-search-panel__suggestions">
            <p className="kamui-search-panel__hint">بحث سريع شائع:</p>
            <div className="kamui-search-panel__chips">
              {QUICK_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="kamui-search-panel__chip"
                  onClick={() => {
                    setQuery(term);
                    inputRef.current?.focus();
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading skeleton pulse */}
        {trimmedQuery && isSearching && (
          <div className="kamui-search-panel__skeletons" aria-busy="true" aria-label="جاري البحث">
            {[0, 1, 2].map((i) => (
              <div key={i} className="kamui-search-skeleton">
                <span className="kamui-search-skeleton__thumb" />
                <div className="kamui-search-skeleton__lines">
                  <span className="kamui-search-skeleton__line kamui-search-skeleton__line--lg" />
                  <span className="kamui-search-skeleton__line kamui-search-skeleton__line--sm" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {trimmedQuery && !isSearching && visibleResults.length > 0 && (
          <div className="kamui-search-panel__results">
            <ul
              id="kamui-search-results-list"
              role="listbox"
              aria-label="نتائج البحث"
              className="kamui-search-panel__list"
            >
              {visibleResults.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={item.id}
                    id={`kamui-search-opt-${item.id}`}
                    role="option"
                    aria-selected={isActive}
                    className={`kamui-search-result${isActive ? ' is-active' : ''}`}
                  >
                    <a
                      href={item.url}
                      className="kamui-search-result__link"
                      onClick={onClose}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <img
                        src={getKamuiProductThumb(item.image, isDark)}
                        alt=""
                        width={48}
                        height={48}
                        className="kamui-search-result__thumb"
                      />
                      <span className="kamui-search-result__body">
                        <span className="kamui-search-result__title">{item.name}</span>
                        <span className="kamui-search-result__meta">
                          {item.specs.os === 'android' ? 'أندرويد' : 'آيفون'}
                          {item.specs.diamonds > 0 ? ` • ${item.specs.diamonds.toLocaleString('en-US')} جوهرة` : ''}
                          {item.specs.exCount > 0 ? ` • ${item.specs.exCount} اكستريم` : ''}
                        </span>
                      </span>
                      <span className="kamui-search-result__price">
                        <strong>{item.price} ر.س</strong>
                        {item.regularPrice && item.regularPrice > item.price && (
                          <del>{item.regularPrice} ر.س</del>
                        )}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="kamui-search-panel__footer">
              <a href={allResultsUrl} className="kamui-search-panel__all" onClick={onClose}>
                <span>عرض جميع النتائج ({results.length})</span>
                <span aria-hidden="true">←</span>
              </a>
            </div>
          </div>
        )}

        {/* Empty state */}
        {trimmedQuery && !isSearching && visibleResults.length === 0 && (
          <div className="kamui-search-panel__empty">
            <p className="kamui-search-panel__empty-title">
              لم يتم العثور على نتائج مطابقة لـ «{trimmedQuery}»
            </p>
            <p className="kamui-search-panel__empty-sub">
              جرّب البحث باسم شخصية اكستريم، أو بعدد الجواهر، أو اختر من الاقتراحات التالية:
            </p>
            <div className="kamui-search-panel__chips">
              {QUICK_SUGGESTIONS.slice(0, 5).map((term) => (
                <button
                  key={term}
                  type="button"
                  className="kamui-search-panel__chip"
                  onClick={() => {
                    setQuery(term);
                    inputRef.current?.focus();
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
            <a href={allResultsUrl} className="kamui-search-panel__all" onClick={onClose}>
              <span>عرض جميع النتائج</span>
              <span aria-hidden="true">←</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
