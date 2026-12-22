import { Suspense, useCallback, useMemo, useState } from 'react';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { BlockHead } from '../common/BlockHead';
import { ProductSkeletons } from '../common/ProductSkeletons';
import { ProductCard } from '../product';
import { useProductCardLayout } from '../../hooks/useProductCardLayout';
import { SallaProductsList } from '@salla.sa/twilight-components-react';

/**
 * `featured-products` home block — a theme-owned custom component (declared in
 * `twilight.json` as `home.featured-products`), replacing the engine's native
 * `component-featured-products` feature. Each tab names its own source
 * (`items[].type` + category / tag / chosen products) and loads its products
 * lazily through `product.list`, so no server-side hydration is needed.
 * Every list is `mode="once"`: the loaders always fetch the first page, so the
 * default `infinite` mode would fetch it again each time a list's end scrolled
 * into view. Every list also names its skeleton: without one the server renders
 * the list's default `<salla-loading>`, whose web component fills its light DOM
 * before React hydrates the block, and React then finds children it never
 * rendered (React #418).
 *
 * Keeps the engine/Twig class names (`tabs`, `tabs-wrapper`, `tabs__item`, `tab-trigger`).
 * {@link featuredProductsConfig} supplies the wrapper `<section>` classes.
 *
 * Its three layouts are separate blocks: `featured-products` (tabs only),
 * `featured-products-special-offer` and `featured-products-special-product`.
 * The older combined block chose one through `show_method`, which saved blocks
 * may still carry, so `featured-products` keeps honoring it.
 *
 * Without a special product the tab grids follow the store's
 * `product_card_layout` (vertical or horizontal), with one tab or several.
 */

const TYPE_TO_SOURCE: Record<string, ProductsListSource> = {
  category: 'categories',
  most_sales: 'sales',
  latest_products: 'latest',
  chosen_products: 'selected',
  top_rated_products: 'top-rated',
  tag: 'tags',
  random_products: 'latest',
};

/**
 * `random_products` tabs. Twig asks the database for random products
 * (`inRandomOrder`) and lists their ids, but the storefront API has no random
 * source, so such a tab loads a pool of the newest products, as many as the API
 * returns in one page, and shows a shuffled few. The list loads in the browser,
 * so the server never renders a different shuffle.
 */
const RANDOM_TYPE = 'random_products';
const RANDOM_POOL = 32;

/** The block's layouts; each is its own home block (see {@link FeaturedProductsSpecialOffer}). */
export type FeaturedProductsShowMethod =
  | 'products_without_special_product'
  | 'special_offer_with_products'
  | 'products_with_special_product';

/** A dropdown-list value as the backend may send it: scalar, `{value|key|id}`, or an array of those. */
type PickerValue = string | number | { id?: unknown; value?: unknown; key?: unknown } | null | undefined;

export interface FeaturedProductsSection {
  name?: string;
  /** Legacy (pre-custom-component) payload: tab name and pre-hydrated stubs. */
  label?: string;
  title?: string;
  products?: Array<{ id?: unknown }>;
  type?: PickerValue | PickerValue[];
  category?: PickerValue | PickerValue[];
  tag?: PickerValue | PickerValue[];
  chosen_products?: PickerValue | PickerValue[] | { source_value?: PickerValue[] } | null;
  special_product?: Product | { source_value?: PickerValue[] } | PickerValue | PickerValue[] | null;
  [key: string]: unknown;
}

export interface FeaturedProductsData {
  view_style?: string | null;
  show_method?: PickerValue | PickerValue[];
  is_slider?: boolean;
  position?: number;
  main_product_title?: string;
  /** Legacy payload heading. */
  title?: string;
  main_product?: Product | { source_value?: PickerValue[] } | PickerValue | PickerValue[] | null;
  items?: FeaturedProductsSection[];
  [key: string]: unknown;
}

type Translate = ReturnType<typeof useTranslation>['t'];

interface Tab {
  key: string;
  label: string;
  source?: ProductsListSource;
  sourceValue?: number[];
  /** Show a shuffled few of the source's first page (see {@link RANDOM_TYPE}). */
  random?: boolean;
}

/** What a list loads: a tab's source, its ids, and whether to shuffle them. */
type TabSource = Required<Pick<Tab, 'source'>> & Pick<Tab, 'sourceValue' | 'random'>;

function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Loads a tab's first `perPage` products; a random tab's come shuffled from a larger pool. */
async function loadTab({ source, sourceValue, random }: TabSource, perPage: number) {
  if (!random) return product.list({ source, sourceValue, perPage });
  const pool = await product.list({ source, sourceValue, perPage: RANDOM_POOL });
  // No next page: a second one would be the next-newest products, not more random ones.
  return { ...pool, items: shuffled(pool.items).slice(0, perPage), next: null };
}

const scalar = (v: unknown): string => {
  if (Array.isArray(v)) return scalar(v[0]);
  if (v && typeof v === 'object') {
    const o = v as { value?: unknown; key?: unknown; id?: unknown };
    return scalar(o.value ?? o.key ?? o.id);
  }
  return v === null || v === undefined ? '' : String(v);
};

const toIds = (v: unknown): number[] => {
  if (v && typeof v === 'object' && !Array.isArray(v) && 'source_value' in v) {
    return toIds((v as { source_value?: unknown }).source_value);
  }
  return (Array.isArray(v) ? v : v === null || v === undefined || v === '' ? [] : [v])
    .map((x) => Number(scalar(x)))
    .filter((id) => Number.isFinite(id) && id > 0);
};

/** Maps one merchant-configured tab to the `product.list` source it should load. */
function resolveTab(
  section: FeaturedProductsSection
): Pick<Tab, 'source' | 'sourceValue' | 'random'> {
  if (Array.isArray(section.products)) {
    return { source: 'selected', sourceValue: toIds(section.products.map((p) => p?.id)) };
  }
  const type = scalar(section.type);
  const source = TYPE_TO_SOURCE[type];
  if (!source) return {};
  if (type === RANDOM_TYPE) return { source, random: true };
  if (source === 'selected') return { source, sourceValue: toIds(section.chosen_products) };
  if (source === 'categories') return { source, sourceValue: toIds(section.category) };
  if (source === 'tags') return { source, sourceValue: toIds(section.tag) };
  return { source };
}

const needsValue = (source: ProductsListSource) =>
  source === 'selected' || source === 'categories' || source === 'tags';

const isValidTab = (tab: Tab) =>
  !!tab.source && (!needsValue(tab.source) || !!tab.sourceValue?.length);

const isFullProduct = (v: unknown): v is Product =>
  !!v && typeof v === 'object' && !Array.isArray(v) && 'name' in v && 'id' in v;

function tabLabel(section: FeaturedProductsSection, index: number, t: Translate): string {
  const explicit = (section.name || section.label || section.title || '').trim();
  return explicit || `${t('blocks.home.featured_products_tab', 'Products')} ${index + 1}`;
}

function TabTriggers({
  tabs,
  active,
  onSelect,
}: {
  tabs: Tab[];
  active: string;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="tabs hide-scroll">
      {tabs.map((tab) => (
        // Toggle buttons that say which one is showing; the active one was marked by its class alone.
        <button
          key={tab.key}
          type="button"
          aria-pressed={active === tab.key}
          onClick={() => onSelect(tab.key)}
          className={`tab-trigger ${active === tab.key ? 'is-active' : ''}`}
        >
          <span className="s-button-text">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}

/** One tab's product grid, loaded lazily from the tab's configured source. */
function TabProductGrid({
  source,
  sourceValue,
  random,
  limit,
  layout = 'vertical',
}: TabSource & {
  limit: number;
  layout?: 'vertical' | 'horizontal';
}) {
  const loader = useCallback(
    () => loadTab({ source, sourceValue, random }, limit),
    [source, sourceValue, random, limit]
  );

  return (
    <Suspense fallback={null}>
      <SallaProductsList
        loader={loader}
        mode="once"
        itemsClassName={`s-products-list-${layout}-cards`}
        skeleton={<ProductSkeletons count={1} />}
        skeletonType="item"
        skeletonCount={limit}
        // A tab with no products shows nothing, as in Twig, not the default placeholder.
        empty={<></>}
      >
        {(items: Product[]) =>
          items
            .slice(0, limit)
            .map((item) => <ProductCard key={item.id} product={item} layout={layout} />)
        }
      </SallaProductsList>
    </Suspense>
  );
}

/** Salla sends -1 for unlimited stock, which the engine's special card would print as "-1 left". */
const withRealQuantity = (item: Product): Product =>
  Number(item.quantity) > 0 ? item : { ...item, quantity: undefined as never };

/** Highlighted product: used as-is when hydrated, otherwise fetched by id. */
function SpecialProduct({ value }: { value: FeaturedProductsData['main_product'] }) {
  const ids = isFullProduct(value) ? [] : toIds(value);
  const loader = useCallback(() => product.list({ source: 'selected', sourceValue: ids, perPage: 1 }), [ids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isFullProduct(value)) return <ProductCard product={withRealQuantity(value)} layout="special" />;
  if (!ids.length) return null;

  return (
    <Suspense fallback={null}>
      <SallaProductsList
        loader={loader}
        mode="once"
        itemsClassName="featured-products__special-list"
        skeleton={<ProductSkeletons count={1} />}
        skeletonType="item"
        skeletonCount={1}
      >
        {(items: Product[]) =>
          items
            .slice(0, 1)
            .map((item) => <ProductCard key={item.id} product={withRealQuantity(item)} layout="special" />)
        }
      </SallaProductsList>
    </Suspense>
  );
}

export function FeaturedProducts({
  data,
  showMethod: fixedShowMethod,
}: {
  data: FeaturedProductsData;
  /** Set by the single-layout blocks; otherwise the layout comes from `data.show_method`. */
  showMethod?: FeaturedProductsShowMethod;
}) {
  const { t } = useTranslation();
  const sections = useMemo(() => (Array.isArray(data.items) ? data.items : []), [data.items]);
  const [active, setActive] = useState('0');
  const cardLayout = useProductCardLayout();

  const tabs: Tab[] = useMemo(
    () =>
      sections.map((section, index) => ({
        key: String(index),
        label: tabLabel(section, index, t),
        ...resolveTab(section),
      })),
    [sections, t]
  );

  if (!sections.length) return null;

  const showMethod = fixedShowMethod ?? scalar(data.show_method);
  const legacySpecial =
    data.main_product && typeof data.main_product === 'object' && 'product' in data.main_product
      ? (data.main_product as { product?: Product | null }).product
      : null;

  if (showMethod === 'products_with_special_product' && !legacySpecial) {
    return <SpecialProductColumns sections={sections} tabs={tabs} />;
  }

  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.key === active));
  const specialValue =
    legacySpecial ?? (showMethod === 'special_offer_with_products' ? data.main_product : null);
  const hasSpecial = isFullProduct(specialValue) || toIds(specialValue).length > 0;
  const hasTabs = tabs.length > 1;
  const mainTitle =
    data.main_product && typeof data.main_product === 'object' && 'title' in data.main_product
      ? (data.main_product as { title?: string }).title
      : '';
  const heading =
    mainTitle ||
    (showMethod === 'special_offer_with_products' ? data.main_product_title : '') ||
    data.title ||
    // A single tab has no tab bar, so its name is the block's title.
    (hasTabs ? '' : sections[0]?.name?.trim());
  // One row under the special product, otherwise two: four across, two on phones.
  const perTab = hasSpecial ? 4 : 8;
  return (
    <>
      {(heading || hasTabs) && (
        <div className="featured-products__header">
          {heading && <BlockHead title={heading} />}
          {hasTabs && (
            <TabTriggers tabs={tabs} active={String(activeIndex)} onSelect={setActive} />
          )}
        </div>
      )}

      <div className="featured-products__layout">
        {hasSpecial && (
          <div className="featured-products__special">
            <SpecialProduct value={specialValue} />
          </div>
        )}

        <div className="tabs-wrapper">
          {tabs.map((tab, index) => (
            <div key={tab.key} className={`tabs__item ${activeIndex === index ? 'is-active' : ''}`}>
              {isValidTab(tab) && (
                <TabProductGrid
                  source={tab.source as ProductsListSource}
                  sourceValue={tab.sourceValue}
                  random={tab.random}
                  limit={perTab}
                  layout={hasSpecial ? 'vertical' : cardLayout}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/**
 * `products_with_special_product`: every section shown (no tab switching), each under
 * its own title with its featured product beside three list cards.
 */
function SpecialProductColumns({
  sections,
  tabs,
}: {
  sections: FeaturedProductsSection[];
  tabs: Tab[];
}) {
  return (
    <div className="featured-products__columns">
      {tabs.map((tab, index) => {
        const special = sections[index]?.special_product;
        const hasSpecial = isFullProduct(special) || toIds(special).length > 0;
        return (
          <div key={tab.key} className="featured-products__column">
            <BlockHead title={tab.label} />
            <div className={`featured-products__column-body${hasSpecial ? ' has-special' : ''}`}>
              {hasSpecial && (
                <div className="featured-products__special">
                  <SpecialProduct value={special} />
                </div>
              )}
              {isValidTab(tab) &&
                (hasSpecial ? (
                  <TabProductGrid
                    source={tab.source as ProductsListSource}
                    sourceValue={tab.sourceValue}
                    random={tab.random}
                    limit={3}
                    layout="horizontal"
                  />
                ) : (
                  <ColumnFromSource
                    source={tab.source as ProductsListSource}
                    sourceValue={tab.sourceValue}
                    random={tab.random}
                  />
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * A column with no featured product picked: its source's first product is
 * featured and the next three are listed beside it, laid out by the list's
 * own grid (`.featured-products__column-grid`).
 */
function ColumnFromSource({ source, sourceValue, random }: TabSource) {
  const loader = useCallback(
    () => loadTab({ source, sourceValue, random }, 4),
    [source, sourceValue, random]
  );

  return (
    <Suspense fallback={null}>
      <SallaProductsList
        loader={loader}
        mode="once"
        itemsClassName="s-products-list-horizontal-cards featured-products__column-grid"
        skeleton={<ProductSkeletons count={1} />}
        skeletonType="item"
        skeletonCount={4}
      >
        {(items: Product[]) =>
          items
            .slice(0, 4)
            .map((item, index) =>
              index === 0 ? (
                <ProductCard key={item.id} product={withRealQuantity(item)} layout="special" />
              ) : (
                <ProductCard key={item.id} product={item} layout="horizontal" />
              )
            )
        }
      </SallaProductsList>
    </Suspense>
  );
}

/** `featured-products-special-offer` home block: a discounted product and its title over the tabs. */
export function FeaturedProductsSpecialOffer({ data }: { data: FeaturedProductsData }) {
  return <FeaturedProducts data={data} showMethod="special_offer_with_products" />;
}

/** `featured-products-special-product` home block: sections one after another, each with its own featured product. */
export function FeaturedProductsWithSpecialProduct({ data }: { data: FeaturedProductsData }) {
  return <FeaturedProducts data={data} showMethod="products_with_special_product" />;
}

/** Wrapper `<section>` config of the three featured-products blocks (`registerHomeComponentConfig`). */
export const featuredProductsConfig = {
  height: '450px',
  id: (data: FeaturedProductsData) =>
    `featured-products-${data.view_style ?? 'default'}-${data.position ?? 0}`,
  // `tabs-initialized` keeps the engine's tab styles from hiding the panels.
  className: 's-block s-block--featured-products s-block-tabs tabs-initialized container',
};
