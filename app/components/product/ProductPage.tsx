import { Fragment, useEffect, useMemo, useState } from 'react';
import { SallaQuickOrder } from '@salla.sa/twilight-components-react/quick-order';
import { SallaOffer } from '@salla.sa/twilight-components-react/offer';
import { SallaComments } from '@salla.sa/twilight-components-react/comments';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useProduct } from '@salla.sa/twilight-theme-engine/hooks/useProduct';
import { useComments } from '@salla.sa/twilight-theme-engine/hooks/useComments';
import { Breadcrumb, RenderWhenVisible } from '@salla.sa/twilight-theme-engine/common';
import { PageBlocks } from '@salla.sa/twilight-theme-engine/home';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { ProductPageProps } from '@salla.sa/twilight-theme-engine/routes/product';
import { ProductGallery } from './ProductGallery';
import { ProductAbout, ProductDetails } from './ProductDetails';
import { AddToCartForm } from './AddToCartForm';
import { KamuiPurchaseInstructions } from './KamuiPurchaseInstructions';
import { ProductWhatsAppHelp } from './ProductWhatsAppHelp';
import { BlockHookSlot } from '../common';
import { ProductsSlider } from '../home';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import { pdpAttrs, priceAttrs } from '../../lib/theme/kamuiProductSettings';

/**
 * "Similar products" slider. A separate component (not inline in
 * `ProductPage`) so `relatedCount` lives *inside* the product's keyed
 * `<Fragment>` and resets for free on every product → product navigation,
 * instead of needing a `useEffect` to reset it by hand.
 */
function RelatedProducts({
  productId,
  title,
  limit,
  enabled = true,
}: {
  productId: number;
  /** `kamui_related_products`; off drops the slider, the app hook slots stay. */
  enabled?: boolean;
  title: string;
  /** `kamui_related_limit`; `undefined` keeps the API's own page size. */
  limit?: number;
}) {
  // `null` until the related-products list resolves; `0` once we know there are
  // none — then the lazy `<section>` / `.container` wrapper is dropped entirely
  // rather than left empty in the DOM.
  const [relatedCount, setRelatedCount] = useState<number | null>(null);

  return (
    <>
      <HookSlot name="product:related.start" />
      {/* Dropped once we know there are no related products, so no empty
          `<section>` / `.container` is left behind. `estimatedHeight="0"`: until
          then, don't reserve 400px for a block that may render nothing. */}
      {enabled && relatedCount !== 0 && (
        <RenderWhenVisible estimatedHeight="0px" className="product-related">
          <div className="container">
            <ProductsSlider
              data={{
                products: { source: 'related', source_value: productId },
                title,
                ...(limit ? { limit } : {}),
                display_all_url: '',
              }}
              onResolve={setRelatedCount}
            />
          </div>
        </RenderWhenVisible>
      )}
      <HookSlot name="product:related.end" />
    </>
  );
}

/**
 * Theme fork of the engine `ProductPage` (wired in from
 * `app/routes/$slug.p$id.tsx`).
 *
 * Same structure as upstream, in the Kamui layout: the gallery beside one card with
 * {@link ProductDetails}, {@link AddToCartForm} and {@link ProductAbout}, then the reviews card,
 * then the theme's scroll-carousel {@link ProductsSlider} for the "similar products" block
 * (matching the homepage product cards). The engine's bottom store-wide testimonials block is dropped —
 * `<SallaComments>` already covers product reviews on this page.
 *
 * Theme Editor settings (`lib/theme/kamuiProductSettings.ts`, appearance and
 * visibility only): the options / specs / mobile buy-bar layouts and the price
 * colour reach the CSS as `data-kamui-*` attributes on the `.container`; the
 * optional blocks (rating, share, wishlist, description, SKU, specs, purchase
 * instructions, related products and its title / count) are switched here.
 *
 * Upgrade notes: `FORKS.md`.
 */
export function ProductPage({ product: initialProduct, page }: ProductPageProps) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const { pdp, price } = useKamuiProductSettings();
  const pageAttrs = { ...pdpAttrs(pdp), ...priceAttrs(price) };
  const { product } = useProduct(initialProduct);
  const { commentsKey } = useComments();
  const blockScope = useMemo(() => ({ product_id: product.id }), [product.id]);

  // The Twig storefront bootstraps `salla.config` with `user.can_comment`; the
  // React SDK init doesn't, so it's `null` and `<salla-comment-form>` (and the
  // `<salla-comments>` container gate) render empty even for eligible buyers.
  // The engine *does* expose the same flag as `store.settings.product
  // .user_can_comment` — copy it across before the lazy comments block mounts.
  useEffect(() => {
    const salla = window.salla;
    if (!salla?.config?.set) return;
    if (salla.config.get('user.can_comment') != null) return;
    const canComment = salla.config.get('store.settings.product.user_can_comment');
    if (typeof canComment !== 'boolean') return;
    salla.config.set('user', { ...(salla.config.get('user') || {}), can_comment: canComment });
  }, []);

  // The engine breadcrumb replaces the product's category crumb with the page
  // you came from (a stored "referrer"). Drop it — synchronously, before
  // `<Breadcrumb>` mounts and reads it — so the real Home › Category › Product
  // trail shows. Guarded: `window` doesn't exist during SSR.
  useState(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage?.removeItem('breadcrumb-referrer');
    } catch {
      /* sessionStorage unavailable (private mode) */
    }
  });

  return (
    // Keyed Fragment (not a wrapper <div>): remounts the whole subtree on a
    // product → product navigation so gallery / form state resets, without
    // adding a node between `#main-content` and the page's sections.
    <Fragment key={product.id}>
      {/* App-block hook `product.single.before_product_info` — above the gallery / info grid */}
      <BlockHookSlot
        name="product.single.before_product_info"
        wrapper="s-before-product-info"
        className="!mt-0"
        scope={blockScope}
      />

      <div className="container product-page" {...pageAttrs}>
        {pdp.showBreadcrumbs && <Breadcrumb page={page} />}

        <HookSlot name="product:start" />

        <div className="product-layout" id={`product-${product.id}`}>
          <ProductGallery
            product={product}
            showWishlist={pdp.showWishlist}
            showSpecs={pdp.showSpecs}
            imageZoom={pdp.imageZoom}
          />

          <div className="main-content product-buybox">
            <HookSlot name="product:details.start" />
            <ProductDetails
              product={initialProduct}
              live={product}
              show={{
                rating: pdp.showRating,
                share: pdp.showShare,
                wishlist: pdp.showWishlist,
                sku: pdp.showSku,
              }}
              showDiscountPercent={price.showDiscountPercent}
            />
            <HookSlot name="product:details.end" />

            <HookSlot name="product:single.form.start" />
            <AddToCartForm product={product} stickyAddToCart={pdp.stickyAddToCart} />
            <HookSlot name="product:single.form.end" />

            <ProductWhatsAppHelp />
            <ProductAbout
              product={initialProduct}
              showTags={pdp.showTags}
              show={{ description: pdp.showDescription, specs: pdp.showSpecs }}
            />
            {/* Twig renders this hook and its merchant blocks after the form */}
            <HookSlot name="product:single.description.end" context={{ product }} />
            <PageBlocks hook="product:single.description.end" scope={blockScope} />

            <SallaQuickOrder className="product-quick-order" />
            {pdp.showInstructions && <KamuiPurchaseInstructions />}
          </div>
        </div>

        <SallaOffer />
      </div>

      {/* App-block hook `product.single.before_customer_reviews` — between the info and the reviews */}
      <BlockHookSlot
        name="product.single.before_customer_reviews"
        wrapper="s-before-reviews"
        scope={blockScope}
      />

      {store.settings?.rating?.show_on_product && (
        // `estimatedHeight="0"`: `RenderWhenVisible` hard-codes `min-height` on its
        // wrapper section and never clears it, so the default 400px leaves an empty
        // gap when the product has no reviews. Comments size themselves once present.
        // The card and its heading show once the component has something in it (`:has()`).
        <div className="container product-reviews">
          <div className="product-reviews__card">
            <h2 className="product-reviews__title">{t('kamui.product.reviews_title')}</h2>
            <RenderWhenVisible estimatedHeight="0px">
              <SallaComments
                key={commentsKey}
                itemId={product.id}
                type={'product' as never}
                hideTitle
              />
            </RenderWhenVisible>
          </div>
        </div>
      )}

      {/* App-block hook `product.single.before_product_recommendations` — between the reviews and related */}
      <BlockHookSlot
        name="product.single.before_product_recommendations"
        wrapper="s-before-related"
        scope={blockScope}
      />

      <RelatedProducts
        productId={product.id}
        enabled={pdp.related}
        title={pdp.relatedTitle || t('pages.products.similar_products')}
        limit={pdp.relatedLimit}
      />

      {/* App-block hook `product.single.after_product_recommendations` — end of the product page */}
      <BlockHookSlot
        name="product.single.after_product_recommendations"
        wrapper="s-after-related"
        scope={blockScope}
      />

      <HookSlot name="product:end" />
    </Fragment>
  );
}
