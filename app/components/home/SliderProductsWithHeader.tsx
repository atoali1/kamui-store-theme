import { useQuery } from '@tanstack/react-query';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { BlockHead } from '../common/BlockHead';
import { ProductSkeletons } from '../common/ProductSkeletons';
import { ScrollCarousel } from '../common/ScrollCarousel';
import { ProductCard } from '../product';

interface ProductsSourceConfig {
  source?: string;
  source_value?: number | number[] | null;
}

export interface SliderProductsWithHeaderData {
  background?: string;
  title?: string;
  description?: string;
  display_all_url?: string;
  products?: ProductsSourceConfig | Product[];
  position?: number;
  [key: string]: unknown;
}

export interface SliderProductsWithHeaderProps {
  data: SliderProductsWithHeaderData;
}

/** The list to ask for: the block's own source, or the ids of the products it was saved with. */
function readSource(field: SliderProductsWithHeaderData['products']): {
  source?: ProductsListSource;
  sourceValue?: number | number[];
} {
  if (field && !Array.isArray(field)) {
    return field.source
      ? {
          source: field.source as ProductsListSource,
          sourceValue: field.source_value ?? undefined,
        }
      : {};
  }
  const ids = (field ?? []).map((item) => item.id).filter((id) => typeof id === 'number');
  return ids.length ? { source: 'selected', sourceValue: ids } : {};
}

/**
 * `slider-products-with-header` home block: a product carousel over the merchant's picture, built
 * like the Kamui section stages (the picture fades into the page behind the cards).
 */
export function SliderProductsWithHeader({ data }: SliderProductsWithHeaderProps) {
  const { background, title, description, display_all_url: displayAll } = data;
  const { source, sourceValue } = readSource(data.products);
  const { data: result, isPending } = useQuery({
    ...product.queries.list({ source: source as ProductsListSource, sourceValue }),
    enabled: !!source,
  });
  const items = result?.items ?? [];
  const showRow = !!source && (isPending || items.length > 0);

  // With no products selected the merchant's header still shows, as in Twig Raed.
  if (!showRow && !background && !title && !description) return null;

  const head = {
    title,
    description,
    displayAllUrl: displayAll && displayAll !== '#' ? displayAll : undefined,
  };

  return (
    <div className="container">
      <div className={`kamui-product-stage${background ? ' has-picture' : ''}`}>
        {background && (
          <div className="kamui-stage__backdrop">
            <Image src={background} alt="" className="kamui-stage__art" width={1233} height={500} />
          </div>
        )}
        <div className="kamui-product-stage__body">
          {showRow ? (
            <ScrollCarousel {...head}>
              {isPending ? (
                <ProductSkeletons />
              ) : (
                items.map((item) => (
                  <div key={item.id} className="s-products-carousel__slide">
                    <ProductCard product={item} layout="vertical" />
                  </div>
                ))
              )}
            </ScrollCarousel>
          ) : (
            <BlockHead {...head} />
          )}
        </div>
      </div>
    </div>
  );
}
