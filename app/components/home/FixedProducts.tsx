import { useQuery } from '@tanstack/react-query';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { BlockHead } from '../common/BlockHead';
import { ProductSkeletons } from '../common/ProductSkeletons';
import { ProductCard } from '../product';
import { blockLimit } from '../../lib/blockLimit';
import { showsDisplayAll } from '../../lib/displayAll';
import { useProductCardLayout } from '../../hooks/useProductCardLayout';

export interface FixedProductsProps {
  data: {
    products: { source: ProductsListSource; source_value?: number[] | null };
    title?: string;
    limit?: number | string;
    display_all_url?: string | null;
    key?: string | null;
    isVertical?: boolean;
    position?: number;
    [key: string]: unknown;
  };
}

/**
 * `fixed-products` home block (`s-block--fixed-products`).
 *
 * Fork of the engine block — identical markup and data flow, only swapped to the
 * theme's {@link ProductCard} wrapper so the grid here gets the same card
 * treatment as every other product list (solid add-to-cart button, wishlist
 * moved to the footer; see `04-components/product.scss`).
 * Registered in `app/router.tsx`.
 *
 * Unlike the engine block, it shows as many products as the merchant's `limit`,
 * not always the first 4.
 *
 * Upgrade notes: `FORKS.md`.
 */
export function FixedProducts({ data }: FixedProductsProps) {
  const title = data.title;
  const limit = blockLimit(data.limit);
  const { theme } = useTwilight();
  // As Twig Raed, the merchant's switch decides: the API sends `isVertical: true` regardless.
  const isVertical =
    useProductCardLayout() === 'vertical' &&
    (theme?.settings?.vertical_fixed_products ?? data.isVertical ?? true);

  const { data: result, isLoading } = useQuery(
    product.queries.list({
      source: data.products.source,
      sourceValue: data.products?.source_value,
      perPage: limit,
    })
  );

  const products = (result?.items ?? []).slice(0, limit);
  if (!isLoading && !products.length) return null;

  const displayAllUrl =
    !isLoading && showsDisplayAll(data.products.source, products.length, limit, result?.next)
      ? data.display_all_url
      : null;

  return (
    <>
      {title && <BlockHead title={title} displayAllUrl={displayAllUrl} />}
      <div
        className={
          's-products-list-wrapper ' +
          (isVertical ? 's-products-list-vertical-cards' : 's-products-list-horizontal-cards')
        }
      >
        {isLoading ? (
          <ProductSkeletons count={Math.min(limit ?? 4, 8)} />
        ) : (
          products.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              layout={isVertical ? 'vertical' : 'horizontal'}
            />
          ))
        )}
      </div>
    </>
  );
}
