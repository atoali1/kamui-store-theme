import { lazy } from 'react';
import { createRouter } from '@salla.sa/twilight-theme-engine/tanstack';
import { registry } from '@salla.sa/twilight-theme-engine';
import {
  registerHomeComponents,
  registerHomeComponentConfig,
  DefaultHomeComponents,
} from '@salla.sa/twilight-theme-engine/routes/home';
import { SliderSkeleton } from '@salla.sa/twilight-components-react';
import { routeTree } from './routeTree.gen';
import {
  Brands,
  CustomTestimonials,
  EnhancedSlider,
  FeaturedProducts,
  featuredProductsConfig,
  FixedProducts,
  LatestProducts,
  MainLinks,
  PhotosSlider,
  ProductsSlider,
  SliderProductsWithHeader,
  EnhancedSquareBanners,
  KamuiHeroBanner,
  KamuiCategoryBannerBlock,
  KamuiExCarousel,
  KamuiProductRailBlock,
  KamuiSectionStageBlock,
  KamuiPromoBanner,
} from './components/home';
import { Blog } from './components/home/Blog';
import { FlashDiscount } from './components/home/FlashDiscount';
import {
  FeaturedProductsSpecialOffer,
  FeaturedProductsWithSpecialProduct,
} from './components/home/FeaturedProducts';
import { PhotosSliderWithText } from './components/home/PhotosSliderWithText';
import { registerThemeHooks } from './hooks';
import { ProductListSkeleton } from './components/product/ProductListSkeleton';

const ProductListPage = lazy(() =>
  import('./components/product/ProductListPage').then((m) => ({ default: m.ProductListPage }))
);

// Register theme-level hooks (AddProductToast, DigitalFilesSettings, etc.)
registerThemeHooks();

registry.register('product:list-page', ProductListPage);
registry.register('product:list-skeleton', ProductListSkeleton);

registerHomeComponents({
  ...DefaultHomeComponents,
  brands: Brands,
  'enhanced-slider': EnhancedSlider,
  'custom-testimonials': CustomTestimonials,
  'main-links': MainLinks,
  'square-links': MainLinks,
  // Replaces the engine Swiper with the theme's scroll carousel (home block +
  // the product page's "similar products" `best-offers-<n>-slider`).
  'products-slider': ProductsSlider,
  // Replaces the engine Swiper with the theme's scroll carousel — same
  // progress bar + arrows as testimonials/products, cards instead of a thin
  // full-width banner strip.
  'photos-slider': PhotosSlider,
  'photos-slider-with-text': PhotosSliderWithText,
  // The renderer checks `home:featured-products:<view_style>` before the bare
  // key (theme-engine `HomePageRenderer.getComponentByPath`), and
  // `...DefaultHomeComponents` above still has the engine's own component
  // registered under the three literal `styleN` variants — leaving those out
  // here would mean only view_style-less / unrecognised blocks ever reach
  // this component, and every `style1`/`style2`/`style3` block keeps
  // rendering the broken engine variants this fork exists to replace.
  'featured-products': FeaturedProducts,
  'featured-products:style1': FeaturedProducts,
  'featured-products:style2': FeaturedProducts,
  'featured-products:style3': FeaturedProducts,
  // The block's other two layouts, each its own block.
  'featured-products-special-offer': FeaturedProductsSpecialOffer,
  'featured-products-special-product': FeaturedProductsWithSpecialProduct,
  // Fork of the engine block so its grid renders the theme's ProductCard wrapper.
  'fixed-products': FixedProducts,
  // Fork of the engine's no-blocks fallback, for the same reason.
  'latest-products': LatestProducts,
  'slider-products-with-header': SliderProductsWithHeader,
  'enhanced-square-banners': EnhancedSquareBanners,
  blog: Blog,
  'flash-discount': FlashDiscount,
  // Kamui Store blocks — each one is a Theme Editor component in twilight.json.
  'kamui-hero-banner': KamuiHeroBanner,
  'kamui-section-stage': KamuiSectionStageBlock,
  'kamui-category-banner': KamuiCategoryBannerBlock,
  'kamui-ex-carousel': KamuiExCarousel,
  'kamui-product-rail': KamuiProductRailBlock,
  'kamui-promo-banner': KamuiPromoBanner,
});

/** A heading and one row of product cards. */
const PRODUCT_ROW_HEIGHT = 'clamp(349px, 248px + 29.6vw, 515px)';

// Wrapper `<section>` classes for `featured-products` — the engine only styles
// the literal `styleN` values; this covers the semantic `view_style`s too.
// The heights reserve the space of blocks that mount late, close to their rendered size.
registerHomeComponentConfig({
  'featured-products': featuredProductsConfig,
  'featured-products-special-offer': featuredProductsConfig,
  'featured-products-special-product': featuredProductsConfig,
  blog: {
    className: 's-block s-block--blog s-block--full-bg',
    height: 'clamp(420px, 390px + 9vw, 500px)',
  },
  'custom-testimonials': {
    className: 's-block s-block--custom-testimonials s-block--full-bg',
    height: '270px',
  },
  testimonial: { height: '285px' },
  'products-slider': { height: PRODUCT_ROW_HEIGHT },
  'flash-discount': { height: PRODUCT_ROW_HEIGHT },
  'slider-products-with-header': { height: 'clamp(470px, 393px + 22.5vw, 666px)' },
  brands: { height: 'clamp(153px, 97px + 8vw, 193px)' },
  'store-features': { height: 'clamp(93px, 560px - 60vw, 300px)' },
  'parallax-background': { height: 'clamp(240px, 36.7vw - 10px, 462px)' },
  youtube: { height: 'calc((min(100vw, 1280px) - 28px) * 0.5625)' },
  // Kamui blocks: `kamui-block` drives the shared section rhythm (kamui-settings.scss).
  // The first three blocks render on the server; the heights below are the
  // reservations for lazily mounted ones, close to their rendered size.
  'kamui-hero-banner': {
    className: 's-block s-block--kamui-hero s-block--full-bg kamui-block',
    height: 'clamp(260px, 33.3vw, 420px)',
  },
  'kamui-section-stage': {
    className: 's-block s-block--kamui-stage s-block--full-bg kamui-block',
    height: 'clamp(320px, 62vw, 800px)',
  },
  'kamui-category-banner': {
    className: 's-block s-block--kamui-category s-block--full-bg kamui-block',
    height: 'clamp(180px, 49vw, 630px)',
  },
  'kamui-ex-carousel': {
    className: 's-block s-block--kamui-ex s-block--full-bg kamui-block',
    height: 'clamp(330px, 58vw, 760px)',
  },
  'kamui-product-rail': {
    className: 's-block s-block--kamui-rail s-block--full-bg kamui-block',
    height: 'clamp(390px, 38vw, 500px)',
  },
  'kamui-promo-banner': {
    className: 's-block s-block--kamui-promo s-block--full-bg kamui-block',
    height: 'clamp(140px, 20vw, 320px)',
  },
  // Lazy placements (blocks 4+): reserve the loaded blocks' height and show the
  // same SliderSkeleton the SSR path shows (sized in home-blocks.scss), not the
  // engine's 400px/200px defaults with mismatched skeletons (CLS on scroll-in).
  'enhanced-slider': {
    height: 'calc(100vw / 2.4)', // the 12:5 slide ratio
    placeholder: <SliderSkeleton />,
    // The boxed variant (`in_container`) is capped at the container width, so
    // its skeleton must be too (home-blocks.scss) or the reservation oversizes.
    className: (data) =>
      `s-block s-block--enhanced-slider${data.in_container ? ' s-block--enhanced-slider-boxed' : ''}`,
  },
  'main-links': {
    height: 'clamp(175px, 144px + 8vw, 209px)',
    placeholder: <SliderSkeleton />,
    // Keeps the engine entry's merge classes; theme config replaces, not merges.
    className: (data) => {
      // The Theme Editor's switch first, then the name the engine's own block uses.
      const mergeWithTop = data.merge_with_top_component ?? data.merge_links_with_top_component;
      return [
        's-block',
        's-block--main-links',
        mergeWithTop && data.position ? 'merge-with-top-component' : '',
        !data.title && mergeWithTop ? 'merged-has-no-title' : '',
      ]
        .filter(Boolean)
        .join(' ');
    },
  },
  'square-links': {
    height: '200px',
    placeholder: <SliderSkeleton />,
  },
  // The centred banner (--stage-w in home-blocks.scss, at the usual 1.7 shape)
  // plus its pager, so the real content doesn't shift the page on load.
  'photos-slider': {
    height: 'calc(min(1260px, 100vw - 3rem, max(18rem, (100vh - 14rem) * 1.7)) / 1.7 + 3.25rem)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider${data.is_repeated ? ' repeated-block' : ''}`,
  },
  'photos-slider-with-text': {
    height: 'clamp(300px, 36vw, 470px)', // a card plus the controls row
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider-with-text${data.in_container ? ' s-block--photos-slider-with-text-boxed' : ''}`,
  },
});

// Singleton for client-side (preserves QueryClient cache across navigations)
// SSR creates fresh instances per request via getRouter()
let clientRouter: ReturnType<typeof createRouter> | null = null;

// TanStack Start expects getRouter() for SSR compatibility
export function getRouter() {
  // On client: reuse existing router to preserve QueryClient cache
  if (typeof window !== 'undefined' && clientRouter) {
    return clientRouter;
  }

  // On SSR or first client load: create new router
  const router = createRouter(routeTree);

  // Cache for client-side
  if (typeof window !== 'undefined') {
    clientRouter = router;
  }

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
