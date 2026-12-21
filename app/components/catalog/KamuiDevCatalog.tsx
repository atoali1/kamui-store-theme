import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useLocation } from '@salla.sa/twilight-theme-engine/providers';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import {
  useFlipList,
  useMotionIntensity,
  useSpecularLight,
} from '../../hooks/useMotionSystem';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { KamuiQuickPeekModal } from '../common/KamuiQuickPeekModal';
import {
  getKamuiProductThumb,
  KAMUI_EX_CHARACTERS,
  KAMUI_ICONS,
} from '../home/kamui/kamuiAssets';
import {
  KAMUI_ALL_DEV_PRODUCTS,
  type KamuiDevFixtureProduct,
  type KamuiOS,
} from '../home/kamui/kamuiDevFixtures';
import { BottomSheet } from '../common';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import {
  cardAttrs,
  filterAttrs,
  listingAttrs,
  type KamuiListingSettings,
} from '../../lib/theme/kamuiProductSettings';

type ExTierFilter = 'all' | '1-10' | '11-20' | '21+';
type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'ex-desc' | 'diamonds-desc';

interface FilterState {
  q: string;
  os: 'all' | KamuiOS;
  minDiamonds: number;
  minFragments: number;
  exTier: ExTierFilter;
  minBf: number;
  exChars: string[];
  minRank: number;
  minSupport: number;
  minPrice: string;
  maxPrice: string;
  onlyAvailable: boolean;
  offersOnly: boolean;
}

function readInitialFilters(searchStr: string, defaultOffers: boolean): FilterState {
  const params = new URLSearchParams(searchStr);
  const rawOs = params.get('os');
  const rawTier = params.get('exTier');
  const rawExChar = params.get('exChar');
  return {
    q: params.get('q') ?? '',
    os: rawOs === 'android' || rawOs === 'ios' ? rawOs : 'all',
    minDiamonds: Number(params.get('minDiamonds')) || 0,
    minFragments: Number(params.get('minFragments')) || 0,
    exTier: rawTier === '1-10' || rawTier === '11-20' || rawTier === '21+' ? rawTier : 'all',
    minBf: Number(params.get('minBf')) || 0,
    exChars: rawExChar ? rawExChar.split(',').filter(Boolean) : [],
    minRank: Number(params.get('minRank')) || 0,
    minSupport: Number(params.get('minSupport')) || 0,
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    onlyAvailable: params.get('available') === '1',
    offersOnly: defaultOffers || params.get('offers') === '1',
  };
}

const EMPTY_FILTERS: FilterState = {
  q: '',
  os: 'all',
  minDiamonds: 0,
  minFragments: 0,
  exTier: 'all',
  minBf: 0,
  exChars: [],
  minRank: 0,
  minSupport: 0,
  minPrice: '',
  maxPrice: '',
  onlyAvailable: false,
  offersOnly: false,
};

const PAGE_SIZE = 12;

const QUICK_SEARCH_CHIPS = [
  'غونكو',
  'تيتش',
  'جوي بوي',
  '5000 جوهرة',
  'أندرويد',
  'آيفون',
] as const;

function matchesFilters(item: KamuiDevFixtureProduct, f: FilterState): boolean {
  if (f.q.trim()) {
    const needle = f.q.trim().toLowerCase();
    const charNames = item.specs.exCharacters
      .map((id) => KAMUI_EX_CHARACTERS.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => `${c!.nameAr} ${c!.nameEn} ${c!.query}`)
      .join(' ');
    const osTerms = item.specs.os === 'android' ? 'android أندرويد' : 'ios آيفون ايفون';
    const hay = `${item.name} ${item.subtitle} ${item.sku} ${charNames} ${osTerms}`.toLowerCase();
    if (!hay.includes(needle)) return false;
  }

  if (f.os !== 'all' && item.specs.os !== f.os) return false;
  if (f.minDiamonds > 0 && item.specs.diamonds < f.minDiamonds) return false;
  if (f.minFragments > 0 && item.specs.fragments < f.minFragments) return false;

  if (f.exTier === '1-10' && (item.specs.exCount < 1 || item.specs.exCount > 10)) return false;
  if (f.exTier === '11-20' && (item.specs.exCount < 11 || item.specs.exCount > 20)) return false;
  if (f.exTier === '21+' && item.specs.exCount < 21) return false;

  if (f.minBf > 0 && item.specs.bfCount < f.minBf) return false;

  if (f.exChars.length > 0) {
    const hasAll = f.exChars.every((id) => item.specs.exCharacters.includes(id));
    if (!hasAll) return false;
  }

  if (f.minRank > 0 && item.specs.rank < f.minRank) return false;
  if (f.minSupport > 0 && item.specs.supportPercent < f.minSupport) return false;

  const minP = Number(f.minPrice);
  const maxP = Number(f.maxPrice);
  if (f.minPrice !== '' && !Number.isNaN(minP) && item.price < minP) return false;
  if (f.maxPrice !== '' && !Number.isNaN(maxP) && item.price > maxP) return false;

  if (f.onlyAvailable && item.availability === 'out_of_stock') return false;
  if (f.offersOnly && !item.regularPrice) return false;

  return true;
}

function FilterPanelBody({
  filters,
  onChange,
  onReset,
  inSheet = false,
  listing,
}: {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  inSheet?: boolean;
  /** Character-filter look and filter icons (`kamui_char_filter_*`, `kamui_filter_show_thumbs`). */
  listing: KamuiListingSettings;
}) {
  const [exSearch, setExSearch] = useState('');
  const [showAllEx, setShowAllEx] = useState(false);

  const visibleExChars = useMemo(() => {
    const needle = exSearch.trim().toLowerCase();
    const list = needle
      ? KAMUI_EX_CHARACTERS.filter(
          (c) =>
            c.nameAr.toLowerCase().includes(needle) ||
            c.nameEn.toLowerCase().includes(needle) ||
            c.query.toLowerCase().includes(needle)
        )
      : KAMUI_EX_CHARACTERS;
    return showAllEx || needle ? list : list.slice(0, 16);
  }, [exSearch, showAllEx]);

  const toggleExChar = (id: string) => {
    const exists = filters.exChars.includes(id);
    onChange({
      exChars: exists ? filters.exChars.filter((c) => c !== id) : [...filters.exChars, id],
    });
  };

  return (
    // The attributes sit on the panel itself: the mobile copy is portalled out of
    // the catalog root by `BottomSheet`.
    <div className={`kamui-filters${inSheet ? ' kamui-filters--sheet' : ''}`} {...filterAttrs(listing)}>
      {!inSheet && (
        <div className="kamui-filters__head">
          <h3>تصفية الحسابات</h3>
          <button type="button" className="kamui-filters__reset" onClick={onReset}>
            إعادة ضبط
          </button>
        </div>
      )}

      {/* 1. Operating System */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">نظام التشغيل</span>
        <div className="kamui-filter-pills kamui-filter-pills--3">
          {([
            ['all', 'الكل'],
            ['android', 'أندرويد'],
            ['ios', 'آيفون iOS'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`kamui-pill-btn${filters.os === val ? ' is-active' : ''}`}
              onClick={() => onChange({ os: val })}
            >
              {val === 'ios' ? (
                <>
                  آيفون <bdi dir="ltr">iOS</bdi>
                </>
              ) : (
                label
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Rainbow Diamonds */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">
          <img src={KAMUI_ICONS.diamond} alt="" width={16} height={16} />
          عدد الجواهر (الحد الأدنى)
        </span>
        <div className="kamui-filter-pills">
          {[0, 2000, 4000, 5000].map((v) => (
            <button
              key={v}
              type="button"
              className={`kamui-pill-btn${filters.minDiamonds === v ? ' is-active' : ''}`}
              onClick={() => onChange({ minDiamonds: v })}
            >
              {v === 0 ? 'الكل' : <bdi dir="ltr">{v}+</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Gold Fragments */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">
          <img src={KAMUI_ICONS.fragment} alt="" width={16} height={16} />
          عدد الأحجار الذهبية
        </span>
        <div className="kamui-filter-pills">
          {[0, 500, 1000, 2000].map((v) => (
            <button
              key={v}
              type="button"
              className={`kamui-pill-btn${filters.minFragments === v ? ' is-active' : ''}`}
              onClick={() => onChange({ minFragments: v })}
            >
              {v === 0 ? 'الكل' : <bdi dir="ltr">{v}+</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 4. EX Character Count */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">عدد شخصيات الإكستريم (EX)</span>
        <div className="kamui-filter-pills">
          {([
            ['all', 'الكل'],
            ['1-10', '1–10 EX'],
            ['11-20', '11–20 EX'],
            ['21+', '21+ EX'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`kamui-pill-btn${filters.exTier === val ? ' is-active' : ''}`}
              onClick={() => onChange({ exTier: val })}
            >
              {val === 'all' ? label : <bdi dir="ltr">{label}</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Specific EX Characters visual selector */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">
          شخصيات EX محددة {filters.exChars.length > 0 && `(${filters.exChars.length})`}
        </span>
        <input
          type="search"
          className="kamui-filter-input"
          placeholder="ابحث باسم الشخصية (غونكو، شانكس، جوي بوي...)"
          value={exSearch}
          onChange={(e) => setExSearch(e.target.value)}
        />
        <div className="kamui-ex-picker">
          {visibleExChars.map((ch) => {
            const active = filters.exChars.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                className={`kamui-ex-picker__btn${active ? ' is-selected' : ''}`}
                title={`${ch.nameAr} — ${ch.nameEn}`}
                aria-label={ch.nameAr}
                aria-pressed={active}
                onClick={() => toggleExChar(ch.id)}
              >
                <img
                  src={ch.miniImage}
                  alt={ch.nameAr}
                  width={40}
                  height={40}
                  loading="lazy"
                  decoding="async"
                />
                {active && (
                  <span className="kamui-ex-picker__check" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {!exSearch && (
          <button
            type="button"
            className="kamui-filters__more-btn"
            onClick={() => setShowAllEx((v) => !v)}
          >
            {showAllEx ? 'عرض أقل' : `عرض جميع شخصيات EX (${KAMUI_EX_CHARACTERS.length})`}
          </button>
        )}
      </div>

      {/* 6. BF Character Count */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">عدد شخصيات الباونتي فيست (BF)</span>
        <div className="kamui-filter-pills">
          {[0, 30, 60, 100].map((v) => (
            <button
              key={v}
              type="button"
              className={`kamui-pill-btn${filters.minBf === v ? ' is-active' : ''}`}
              onClick={() => onChange({ minBf: v })}
            >
              {v === 0 ? 'الكل' : <bdi dir="ltr">{v}+</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 7. Account Rank */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">رتبة الحساب (Rank)</span>
        <div className="kamui-filter-pills">
          {[0, 30, 60, 90].map((v) => (
            <button
              key={v}
              type="button"
              className={`kamui-pill-btn${filters.minRank === v ? ' is-active' : ''}`}
              onClick={() => onChange({ minRank: v })}
            >
              {v === 0 ? 'الكل' : <bdi dir="ltr">Rank {v}+</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 8. Support Percentage */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">نسبة الدعم (Support %)</span>
        <div className="kamui-filter-pills">
          {[0, 130, 150, 160].map((v) => (
            <button
              key={v}
              type="button"
              className={`kamui-pill-btn${filters.minSupport === v ? ' is-active' : ''}`}
              onClick={() => onChange({ minSupport: v })}
            >
              {v === 0 ? 'الكل' : <bdi dir="ltr">{v}%+</bdi>}
            </button>
          ))}
        </div>
      </div>

      {/* 9. Price Range */}
      <div className="kamui-filter-group">
        <span className="kamui-filter-group__label">نطاق السعر (ر.س)</span>
        <div className="kamui-price-range">
          <input
            type="number"
            min={0}
            placeholder="من"
            className="kamui-filter-input"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
          />
          <span>—</span>
          <input
            type="number"
            min={0}
            placeholder="إلى"
            className="kamui-filter-input"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
          />
        </div>
      </div>

      {/* 10. Availability */}
      <div className="kamui-filter-group">
        <label className="kamui-switch-row">
          <input
            type="checkbox"
            checked={filters.onlyAvailable}
            onChange={(e) => onChange({ onlyAvailable: e.target.checked })}
          />
          <span>عرض الحسابات المتوفرة فقط</span>
        </label>
      </div>
    </div>
  );
}

export interface KamuiDevCatalogProps {
  title: string;
  defaultOffers?: boolean;
}

/**
 * Full-featured local development OPBR Catalog & Filter experience (`import.meta.env.DEV` only).
 * Demonstrates all 10 OPBR filters, visual EX character selection, active filter chips,
 * grid/list toggle, sorting, search, mobile filter drawer, and load-more pagination.
 *
 * Follows the Theme Editor's product settings (`lib/theme/kamuiProductSettings.ts`)
 * like Salla's own listing: grid columns, toolbar, card look, prices, quick-peek,
 * the character-filter look and filter icons, and `product_card_layout` for the
 * starting view.
 */
export function KamuiDevCatalog({ title, defaultOffers = false }: KamuiDevCatalogProps) {
  const location = useLocation();
  const { isDark } = useKamuiTheme();
  const intensity = useMotionIntensity();
  const handleSpecular = useSpecularLight(intensity);
  const { card, price, listing } = useKamuiProductSettings();
  const layoutView = card.layout === 'horizontal' ? 'list' : 'grid';
  const [filters, setFilters] = useState<FilterState>(() =>
    readInitialFilters(location.searchStr, defaultOffers)
  );
  const [sort, setSort] = useState<SortKey>('newest');
  const [chosenView, setView] = useState<'grid' | 'list' | null>(null);
  // The merchant's card layout until the visitor picks one (and always, with the toolbar hidden).
  const view = listing.showToolbar ? (chosenView ?? layoutView) : layoutView;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [peekProduct, setPeekProduct] = useState<KamuiDevFixtureProduct | null>(null);
  const [dockVisible, setDockVisible] = useState(false);

  // Signature Interaction #3: Scroll-aware floating filter & count dock
  useEffect(() => {
    const onScroll = () => setDockVisible(window.scrollY > 340);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const patchFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setVisibleCount(PAGE_SIZE);
  };

  const resetAll = () => {
    setFilters(EMPTY_FILTERS);
    setVisibleCount(PAGE_SIZE);
  };

  const filtered = useMemo(() => {
    const list = KAMUI_ALL_DEV_PRODUCTS.filter((item) => matchesFilters(item, filters));
    switch (sort) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'ex-desc':
        return [...list].sort((a, b) => b.specs.exCount - a.specs.exCount);
      case 'diamonds-desc':
        return [...list].sort((a, b) => b.specs.diamonds - a.specs.diamonds);
      default:
        return list;
    }
  }, [filters, sort]);

  const activeChips = useMemo(() => {
    const chips: { key: string; label: ReactNode; remove: () => void }[] = [];
    if (filters.q.trim()) {
      chips.push({ key: 'q', label: `بحث: ${filters.q}`, remove: () => patchFilters({ q: '' }) });
    }
    if (filters.os !== 'all') {
      chips.push({
        key: 'os',
        label:
          filters.os === 'android' ? (
            'نظام: أندرويد'
          ) : (
            <>
              نظام: آيفون <bdi dir="ltr">iOS</bdi>
            </>
          ),
        remove: () => patchFilters({ os: 'all' }),
      });
    }
    if (filters.minDiamonds > 0) {
      chips.push({
        key: 'dia',
        label: (
          <>
            <bdi dir="ltr">{filters.minDiamonds}+</bdi> جوهرة
          </>
        ),
        remove: () => patchFilters({ minDiamonds: 0 }),
      });
    }
    if (filters.minFragments > 0) {
      chips.push({
        key: 'frag',
        label: (
          <>
            <bdi dir="ltr">{filters.minFragments}+</bdi> حجر
          </>
        ),
        remove: () => patchFilters({ minFragments: 0 }),
      });
    }
    if (filters.exTier !== 'all') {
      chips.push({
        key: 'tier',
        label: (
          <>
            فئة: <bdi dir="ltr">{filters.exTier} EX</bdi>
          </>
        ),
        remove: () => patchFilters({ exTier: 'all' }),
      });
    }
    if (filters.minBf > 0) {
      chips.push({
        key: 'bf',
        label: <bdi dir="ltr">{filters.minBf}+ BF</bdi>,
        remove: () => patchFilters({ minBf: 0 }),
      });
    }
    for (const id of filters.exChars) {
      const ch = KAMUI_EX_CHARACTERS.find((c) => c.id === id);
      chips.push({
        key: `ex-${id}`,
        label: `شخصية: ${ch?.nameAr ?? id}`,
        remove: () => patchFilters({ exChars: filters.exChars.filter((c) => c !== id) }),
      });
    }
    if (filters.minRank > 0) {
      chips.push({
        key: 'rank',
        label: <bdi dir="ltr">Rank {filters.minRank}+</bdi>,
        remove: () => patchFilters({ minRank: 0 }),
      });
    }
    if (filters.minSupport > 0) {
      chips.push({
        key: 'sup',
        label: <bdi dir="ltr">Support {filters.minSupport}%+</bdi>,
        remove: () => patchFilters({ minSupport: 0 }),
      });
    }
    if (filters.minPrice || filters.maxPrice) {
      chips.push({
        key: 'price',
        label: `السعر: ${filters.minPrice || '0'} – ${filters.maxPrice || '∞'} ر.س`,
        remove: () => patchFilters({ minPrice: '', maxPrice: '' }),
      });
    }
    if (filters.onlyAvailable) {
      chips.push({
        key: 'avail',
        label: 'متوفر فقط',
        remove: () => patchFilters({ onlyAvailable: false }),
      });
    }
    if (filters.offersOnly) {
      chips.push({
        key: 'offers',
        label: 'العروض والخصومات',
        remove: () => patchFilters({ offersOnly: false }),
      });
    }
    return chips;
  }, [filters]);

  const shown = filtered.slice(0, visibleCount);
  const hasMore = shown.length < filtered.length;
  const flipKey = `${view}|${sort}|${shown.map((s) => s.id).join(',')}`;
  const flipGridRef = useFlipList(flipKey, intensity);

  const resolvedTitle =
    title && !title.includes('.')
      ? title
      : defaultOffers
        ? 'العروض والخصومات'
        : 'جميع حسابات باونتي راش';

  return (
    <div
      className="kamui-container kamui-catalog"
      {...cardAttrs(card, price)}
      {...listingAttrs(listing)}
    >
      {/* Header + Search */}
      <div className="kamui-catalog__hero">
        <div>
          <span className="kamui-stage__kicker">كتالوج كاموي ستور</span>
          <h1 className="kamui-catalog__title hidden md:block">
            {resolvedTitle}
          </h1>
          <p className="kamui-catalog__count">
            تم العثور على <strong><AnimatedNumber value={filtered.length} /></strong> حساب مطابق
          </p>
        </div>

        <div className="kamui-catalog__search-wrap">
          <div className="kamui-catalog__search-box">
            <svg
              className="kamui-catalog__search-icon"
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              className="kamui-catalog__search"
              placeholder="ابحث عن شخصية EX أو عدد الجواهر..."
              value={filters.q}
              onChange={(e) => patchFilters({ q: e.target.value })}
            />
            {filters.q && (
              <button
                type="button"
                className="kamui-catalog__search-clear"
                aria-label="مسح البحث"
                onClick={() => patchFilters({ q: '' })}
              >
                ×
              </button>
            )}
          </div>
          <div className="kamui-search-chips" role="group" aria-label="عمليات بحث سريعة">
            {QUICK_SEARCH_CHIPS.map((term) => {
              const active = filters.q.trim() === term;
              return (
                <button
                  key={term}
                  type="button"
                  className={`kamui-search-chip${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => patchFilters({ q: active ? '' : term })}
                >
                  {term}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Toolbar: Mobile Filter trigger, Desktop Quick OS Pills, Sort, Grid/List with fluid sliding indicator */}
      <div
        className={`kamui-catalog__toolbar${listing.showToolbar ? '' : ' kamui-catalog__toolbar--minimal lg:hidden'}`}
      >
        <button
          type="button"
          className="kamui-catalog__filter-btn lg:hidden"
          onClick={() => setDrawerOpen(true)}
        >
          تصفية الحسابات
          {activeChips.length > 0 && <span className="kamui-badge-count">{activeChips.length}</span>}
        </button>

        {listing.showToolbar && (
        <div
          className="kamui-toolbar-quick hidden lg:flex"
          role="group"
          aria-label="تصفية سريعة حسب نظام التشغيل"
        >
          {([
            ['all', 'الكل'],
            ['android', 'أندرويد'],
            ['ios', 'آيفون'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`kamui-pill-btn${filters.os === val ? ' is-active' : ''}`}
              aria-pressed={filters.os === val}
              onClick={() => patchFilters({ os: val })}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        {listing.showToolbar && (
        <div className="kamui-catalog__toolbar-end">
          <label className="kamui-sort-select">
            <span>الترتيب:</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="newest">الأحدث إضافة</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
              <option value="ex-desc">الأكثر شخصيات إكستريم</option>
              <option value="diamonds-desc">الأكثر جواهر</option>
            </select>
          </label>

          <div
            className={`kamui-view-toggle kamui-view-toggle--${view}`}
            role="group"
            aria-label="طريقة العرض"
          >
            <span className="kamui-view-toggle__slider" aria-hidden="true" />
            <button
              type="button"
              className={view === 'grid' ? 'is-active' : ''}
              onClick={() => setView('grid')}
              aria-label="عرض شبكي"
              aria-pressed={view === 'grid'}
            >
              شبكة
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-active' : ''}
              onClick={() => setView('list')}
              aria-label="عرض قائمة"
              aria-pressed={view === 'list'}
            >
              قائمة
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="kamui-active-chips" role="region" aria-label="الفلاتر النشطة">
          {activeChips.map((chip) => (
            <button key={chip.key} type="button" className="kamui-chip" onClick={chip.remove}>
              <span>{chip.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="kamui-chip kamui-chip--reset" onClick={resetAll}>
            مسح الكل
          </button>
        </div>
      )}

      {/* Main Split: Desktop Sidebar + FLIP-Animated Responsive Product Grid */}
      <div className="kamui-catalog__layout">
        <aside className="kamui-catalog__sidebar hidden lg:block">
          <FilterPanelBody
            filters={filters}
            onChange={patchFilters}
            onReset={resetAll}
            listing={listing}
          />
        </aside>

        <div className="kamui-catalog__main">
          {shown.length === 0 ? (
            <div className="kamui-empty-card">
              <p className="kamui-empty-card__title">لا توجد حسابات مطابقة للفلاتر الحالية</p>
              <p className="kamui-empty-card__desc">
                جرّب تقليل عدد الفلاتر أو إعادة الضبط لعرض جميع الحسابات المتوفرة.
              </p>
              <button type="button" className="kamui-hero__cta" onClick={resetAll}>
                إعادة ضبط جميع الفلاتر
              </button>
            </div>
          ) : (
            <>
              <div
                ref={flipGridRef}
                className={`kamui-catalog-grid kamui-catalog-grid--${view}`}
              >
                {shown.map((item) => {
                  const isOut = item.availability === 'out_of_stock';
                  return (
                    <article
                      key={item.id}
                      data-flip-id={item.id}
                      onPointerMove={handleSpecular}
                      className={`kamui-dev-card kamui-specular${view === 'list' ? ' kamui-dev-card--list' : ''}${isOut ? ' is-sold-out' : ''}`}
                    >
                      <div
                        className="kamui-dev-card__media"
                        style={{ viewTransitionName: `kamui-prod-${item.id}` } as React.CSSProperties}
                      >
                        <Link to={item.url} className="kamui-dev-card__media-link" aria-label={item.name}>
                          {isOut ? (
                            <span className="kamui-dev-card__badge kamui-dev-card__badge--sold">نفذت الكمية</span>
                          ) : (
                            item.badge && <span className="kamui-dev-card__badge">{item.badge}</span>
                          )}
                          <span className="kamui-dev-card__os-tag kamui-dev-card__os">
                            {item.specs.os === 'android' ? 'Android' : 'iOS'}
                          </span>
                          <img
                            src={getKamuiProductThumb(item.image, isDark)}
                            alt={item.name}
                            className="kamui-dev-card__img"
                            loading="lazy"
                            width={400}
                            height={400}
                          />
                        </Link>
                        {card.showQuickPeek && (
                          <button
                            type="button"
                            className="kamui-quickpeek-trigger"
                            aria-label={`نظرة سريعة على ${item.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setPeekProduct(item);
                            }}
                          >
                            نظرة سريعة
                          </button>
                        )}
                      </div>

                      <div className="kamui-dev-card__body">
                        <Link to={item.url} className="kamui-dev-card__title">
                          {item.name}
                        </Link>

                        {view === 'list' && (
                          <p className="kamui-dev-card__subtitle">{item.subtitle}</p>
                        )}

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
                          <span>
                            <bdi dir="ltr">Rank {item.specs.rank}</bdi>
                          </span>
                        </div>

                        <div className="kamui-dev-card__price-row">
                          <span className="kamui-dev-card__price">
                            {item.price.toLocaleString('ar-SA')}{' '}
                            <span className="kamui-dev-card__currency">ر.س</span>
                          </span>
                          {item.regularPrice && (
                            <span className="kamui-dev-card__old-price">
                              {item.regularPrice.toLocaleString('ar-SA')} ر.س
                            </span>
                          )}
                          {price.showDiscountPercent &&
                            item.regularPrice &&
                            item.regularPrice > item.price && (
                              <span className="kamui-card-discount">
                                <bdi dir="ltr">
                                  -{Math.round(((item.regularPrice - item.price) / item.regularPrice) * 100)}%
                                </bdi>
                              </span>
                            )}
                        </div>

                        {card.showAddButton && (
                          <div className="kamui-dev-card__footer">
                            <Link
                              to={item.url}
                              className={`kamui-dev-card__btn kamui-dev-card__btn--link${isOut ? ' is-disabled' : ''}`}
                            >
                              {isOut ? 'عرض التفاصيل' : 'استعراض وشراء'}
                            </Link>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <div className="kamui-load-more">
                  <button
                    type="button"
                    className="kamui-hero__cta"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    عرض المزيد من الحسابات ({filtered.length - shown.length} متبقي)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Signature Interaction #3: Scroll-Aware Floating Filter & Live Result Dock */}
      <div
        className={`kamui-scroll-dock${dockVisible ? ' is-visible' : ''}`}
        role="region"
        aria-label="شريط التصفية السريع"
      >
        <span className="kamui-scroll-dock__count">
          <strong><AnimatedNumber value={filtered.length} /></strong> حساب
        </span>
        <button
          type="button"
          className="kamui-scroll-dock__btn"
          onClick={() => {
            if (window.innerWidth < 1024) setDrawerOpen(true);
            else window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          تصفية {activeChips.length > 0 && `(${activeChips.length})`}
        </button>
        {activeChips.length > 0 && (
          <button type="button" className="kamui-scroll-dock__reset" onClick={resetAll}>
            إعادة ضبط
          </button>
        )}
      </div>

      {/* Signature Interaction #2: Quick-Peek Inspector Modal */}
      <KamuiQuickPeekModal product={peekProduct} onClose={() => setPeekProduct(null)} />

      {/* Mobile Filter Drawer */}
      <BottomSheet
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="تصفية الحسابات"
      >
        <div className="kamui-mobile-filter-sheet">
          <FilterPanelBody
            filters={filters}
            onChange={patchFilters}
            onReset={resetAll}
            inSheet
            listing={listing}
          />
          <div className="kamui-sheet-footer">
            <button
              type="button"
              className="kamui-hero__cta flex-1 justify-center"
              onClick={() => setDrawerOpen(false)}
            >
              عرض النتائج ({filtered.length})
            </button>
            {activeChips.length > 0 && (
              <button
                type="button"
                className="kamui-filters__reset"
                onClick={resetAll}
              >
                إعادة ضبط
              </button>
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
