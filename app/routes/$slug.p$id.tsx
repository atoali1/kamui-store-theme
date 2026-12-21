import { createFileRoute } from '@tanstack/react-router';
import { Product } from '@salla.sa/twilight-theme-engine/routes/product';
import type { ProductPageProps } from '@salla.sa/twilight-theme-engine/routes/product';
import { ProductDetailSkeleton } from '@salla.sa/twilight-theme-engine/skeleton';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { ProductPage } from '../components/product/ProductPage';
import { KamuiProductDetailView } from '../components/product/KamuiProductDetailView';
import {
  findKamuiDevProduct,
  type KamuiDevFixtureProduct,
} from '../components/home/kamui/kamuiDevFixtures';

type ProductRouteData =
  | ({ kind: 'kamui-dev'; devProduct: KamuiDevFixtureProduct } & Partial<ProductPageProps>)
  | ({ kind?: 'salla' } & ProductPageProps);

export const Route = createFileRoute('/{-$locale}/$slug/p{$id}')({
  loader: async ({ params }): Promise<ProductRouteData> => {
    // Keep the product's own category trail instead of the page the visitor came from.
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage?.removeItem('breadcrumb-referrer');
      }
    } catch {
      /* private mode */
    }

    if (import.meta.env.DEV && params.id.startsWith('kamui-dev-')) {
      const devProduct = findKamuiDevProduct(params.id);
      if (devProduct) {
        return { kind: 'kamui-dev', devProduct };
      }
    }

    return Product.loader({ params: { id: params.id }, locale: params.locale });
  },
  head: (ctx) => {
    const loaderData = ctx.loaderData as ProductRouteData | undefined;
    if (loaderData?.kind === 'kamui-dev') {
      return {
        meta: [{ title: `${loaderData.devProduct.name} | Kamui Store` }],
      };
    }
    return withHead(Product)(ctx as never);
  },
  pendingComponent: () => <ProductDetailSkeleton />,
  component: ProductComponent,
});

function ProductComponent() {
  const data = Route.useLoaderData() as ProductRouteData;
  if (data.kind === 'kamui-dev') {
    return <KamuiProductDetailView key={data.devProduct.id} product={data.devProduct} />;
  }
  // Remount for each product so the previous product's state resets.
  return <ProductPage key={data.product.id} {...data} />;
}
