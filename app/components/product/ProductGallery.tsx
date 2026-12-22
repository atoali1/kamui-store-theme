import {
  type ComponentRef,
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { SallaSlider } from '@salla.sa/twilight-components-react/slider';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { isNativeApp } from '@salla.sa/twilight-theme-engine/native-app';
import type { Product, ProductImage } from '@salla.sa/twilight-theme-engine/types';
import { useHydrated } from '../../hooks/useHydrated';
import { useMobileViewport } from '../../hooks/useMobileViewport';
import { ProductMetadata } from './ProductMetadata';

export interface ProductGalleryProps {
  product: Product;
  /** `kamui_pdp_show_wishlist` — the phones' heart, in the strip above the picture. */
  showWishlist?: boolean;
  /** `kamui_pdp_show_specs` — the desktop copy of the metadata / specs block. */
  showSpecs?: boolean;
  /** `imageZoom` — hover magnifier on the slide images (mouse only). */
  imageZoom?: boolean;
}

type GalleryMedia = { url: string; type: 'image' | 'video' | '3d-image' };
// The engine's `SallaMobile` type lists `openGallery` only from twilight-platform #439.
type NativeGalleryBridge = {
  openGallery?: (images: ProductImage[], selected?: ProductImage) => boolean;
};

/**
 * The engine's own `mobile::gallery.open` payload from before `salla.mobile.openGallery`: a video's
 * link and a 3D model's file go in `url`, with no ids. Sent when the SDK has no `openGallery`
 * (Twilight before 2.14.569) or declines inside the app, so those stores keep the gallery they had.
 */
function legacyGalleryMedia(images: ProductImage[]): GalleryMedia[] {
  return images.flatMap<GalleryMedia>((image) => {
    if (image.three_d_image_url) return [{ url: image.three_d_image_url, type: '3d-image' }];
    if (image.video_url) return [{ url: image.video_url, type: 'video' }];
    return image.url ? [{ url: image.url, type: 'image' }] : [];
  });
}

const OBJECT_FITS = ['contain', 'cover'] as const;
type ObjectFit = (typeof OBJECT_FITS)[number];

/**
 * Read the `slider_background_size` dropdown setting (string, or `[{value}]`). A store
 * that never saved it gets `contain`, the default `twilight.json` declares.
 */
function sliderObjectFit(raw: unknown): ObjectFit {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const value =
    typeof first === 'string' ? first : (first as { value?: string } | undefined)?.value;
  return (OBJECT_FITS as readonly string[]).includes(value ?? '')
    ? (value as ObjectFit)
    : 'contain';
}

/** Width / height written in a Salla image URL (`…-500x230.6-….jpg`), when it has one. */
function urlRatio(url: string | undefined): number | undefined {
  const size = /-(\d{2,4}(?:\.\d+)?)x(\d{2,4}(?:\.\d+)?)-/.exec(url ?? '');
  return size ? Number(size[1]) / Number(size[2]) : undefined;
}

/** Narrower than this counts as a square poster: it needs no strip above it. */
const SQUARE_RATIO = 1.35;

/**
 * Theme fork of the engine `ProductGallery`.
 *
 * Differs from upstream:
 *  - the frame takes the first picture's own proportions (`--kg-ratio`, read from the
 *    image URL), so an account screenshot is shown whole. The discount, "full screen" and
 *    the phones' heart sit in a strip above it and never cover game information; a square
 *    poster has no strip. Styles: `06-kamui/product.scss`.
 *  - the thumbnails show on phones too, and run `slidesPerView: 'auto'` (`thumbsConfig`),
 *    so Swiper measures their real CSS width.
 *  - `<SallaMetadata>` (specs table) renders here, below the slider, instead of
 *    in the buy-box column — so the column drops its `md:sticky` when a product
 *    has metadata.
 *  - the Salla app's gallery opens through `salla.mobile.openGallery` on the
 *    tapped item, as the engine does from twilight-platform #439 (not in an
 *    engine release yet).
 *  - the `slider_background_size` setting reaches `<Image>` as `objectFit`. Upstream
 *    puts `object-${fit}` in `className`, but `<Image>` appends its own
 *    `object-cover` default after it, and `.object-cover` comes later in the CSS,
 *    so `contain` (the declared default) never applied and photos were cropped.
 *  - the `imageZoom` setting (declared in `twilight.json`, never read upstream)
 *    turns on a hover magnifier: the slide follows the pointer through the
 *    `--zoom-x` / `--zoom-y` variables (`kamui-settings-product.scss`). Mouse
 *    pointers only, so a tap still opens the lightbox.
 *
 * Upgrade notes: `FORKS.md`.
 */
export function ProductGallery({
  product,
  showWishlist = true,
  showSpecs = true,
  imageZoom = false,
}: ProductGalleryProps) {
  const { t } = useTranslation();
  const wishlist = useWishlist();
  const { theme } = useTwilight();
  const sliderId = `details-slider-${product.id}`;
  const sliderRef = useRef<ComponentRef<typeof SallaSlider>>(null);
  const objectFit = sliderObjectFit(theme.settings.slider_background_size);
  const hydrated = useHydrated();
  const isMobile = useMobileViewport();
  // `onAfterInit` fires once Swiper actually finishes laying the slider out —
  // later than `hydrated` (which only means React has mounted; the slider web
  // component upgrades and initializes on its own, separate timeline).
  const [sliderReady, setSliderReady] = useState(false);

  // Twig Raed's fsLightbox; it reads `window` on import, so it loads once the slides are laid out.
  const lightboxReady = useRef(false);
  useEffect(() => {
    if (!sliderReady) return;
    let active = true;
    import('fslightbox')
      .then(() => active && window.refreshFsLightbox?.())
      // Without it the slides stay links to the file, as on Twig before its script runs.
      .catch(() => undefined)
      .finally(() => {
        if (active) lightboxReady.current = true;
      });
    return () => {
      active = false;
    };
  }, [sliderReady, product.id]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = sliderRef.current;
      if (!el?.parentElement) return;
      const { parentElement, nextSibling } = el;
      parentElement.removeChild(el);
      parentElement.insertBefore(el, nextSibling);
    });
    return () => cancelAnimationFrame(raf);
  }, [sliderId]);

  // The product-details API only returns `image` (singular).
  // Fall back so the main image always renders even without the full gallery array.
  const images: ProductImage[] =
    product.images && product.images.length > 0
      ? product.images
      : product.image?.url
        ? [product.image]
        : [];

  const { posterUrl, hidePoster } = useSliderPoster(images[0]);

  // Only a picture whose URL has no size waits for its file to tell its proportions.
  const [loadedRatio, setLoadedRatio] = useState<number>();
  const ratio = urlRatio(images[0]?.url) ?? loadedRatio;
  const isSquare = ratio !== undefined && ratio < SQUARE_RATIO;

  const hasManyImages = images.length > 1;
  const inWishlist = wishlist.has(Number(product.id));
  const openNativeGallery = (selected: ProductImage) => {
    if (!isNativeApp()) return false;
    const mobile = window.salla?.mobile as
      | (NonNullable<typeof window.salla>['mobile'] & NativeGalleryBridge)
      | undefined;
    if (mobile?.openGallery?.(images, selected)) return true;
    window.salla?.event.dispatch('mobile::gallery.open', { images: legacyGalleryMedia(images) });
    return true;
  };

  return (
    // Sticky only when there's nothing under the slider; with `<SallaMetadata>`
    // below it the column is tall, so let it scroll with the page instead.
    <div
      className={galleryClassName(product, images[0], { zoom: imageZoom, square: isSquare })}
      style={
        ratio
          ? ({ '--kg-ratio': Math.min(2.6, Math.max(0.8, ratio)).toFixed(3) } as CSSProperties)
          : undefined
      }
    >
      <div className="product-gallery__strip">
        {product.promotion_title && (
          <span className="product-gallery__promo">{product.promotion_title}</span>
        )}
        {showWishlist && (
          <button
            type="button"
            className={`product-gallery__heart btn--wishlist ${inWishlist ? 'is-added' : 'not-added'}`}
            data-id={product.id}
            onClick={() => window.salla?.wishlist?.toggle?.(product.id)}
            aria-label={t('pages.products.add_to_wishlist', 'Add to wishlist')}
            aria-pressed={inWishlist}
          >
            <i className="sicon-heart" aria-hidden="true" />
          </button>
        )}
      </div>

      <SallaSlider
        ref={sliderRef}
        id={sliderId}
        className={`product-gallery__slider${hasManyImages ? '' : ' product-gallery__slider--single'}`}
        type="thumbs"
        loop={false}
        autoHeight
        listenToThumbnailsOption
        showThumbsControls={false}
        sliderConfig={{ watchOverflow: true, autoHeight: true }}
        thumbsConfig={{ slidesPerView: 'auto', spaceBetween: 8 }}
        onAfterInit={() => {
          setSliderReady(true);
          hidePoster();
        }}
      >
        {product.calories && (
          <div className="product-gallery__calories">
            <b>{product.calories}</b>
            <span>{t('pages.products.calories', 'Calories')}</span>
          </div>
        )}

        <div slot="items">
          {images.map((image, index) => (
            <ImageSlide
              key={image.id ?? image.three_d_image_url ?? image.video_url ?? image.url}
              image={image}
              product={product}
              index={index}
              objectFit={objectFit}
              lightboxReady={lightboxReady}
              onNativeOpen={openNativeGallery}
              onRatio={index === 0 ? setLoadedRatio : undefined}
              zoom={imageZoom}
            />
          ))}
        </div>

        {hasManyImages && (
          <div slot="thumbs">
            {images.map((image, index) => (
              <ThumbSlide
                key={image.id ?? image.three_d_image_url ?? image.video_url ?? image.url}
                image={image}
                index={index}
              />
            ))}
          </div>
        )}
      </SallaSlider>

      {posterUrl && (
        <div className="product-gallery__poster" aria-hidden="true">
          <div className="product-gallery__frame">
            <Image
              src={posterUrl}
              alt=""
              className="h-full w-full"
              objectFit={objectFit}
              priority
              noWrapper
            />
          </div>
        </div>
      )}

      {/* Product metadata / specs — on `md`+ it renders here, below the slider.
          On mobile it moves to the end of the description in `ProductDetails`.
          Both copies render until hydration completes (matches the pre-hydration
          CSS-hidden state exactly, so no SSR/first-paint mismatch) — once
          `hydrated`, only the copy the current viewport actually shows stays
          mounted, so a `has_metadata` product doesn't run two full
          `<SallaMetadata>` instances (each its own async spec fetch, its own
          MutationObserver, its own click listener) for the rest of the page's
          life on every load. */}
      {product.has_metadata && showSpecs && (!hydrated || !isMobile) && (
        <ProductMetadata className="mt-8 hidden md:block" />
      )}
    </div>
  );
}

function galleryClassName(
  product: Product,
  first: ProductImage | undefined,
  { zoom, square }: { zoom: boolean; square: boolean }
): string {
  return [
    'product-gallery sidebar',
    first?.three_d_image_url && 'product-gallery--model',
    square && 'product-gallery--square',
    zoom && 'product-gallery--zoom',
    !product.has_metadata && 'product-gallery--sticky',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * SSR copy of the first image over the slider until Swiper is up. SallaSlider renders only a
 * skeleton until hydration, so the main image (the LCP) used to be requested late.
 */
function useSliderPoster(first: ProductImage | undefined) {
  const url = first?.three_d_image_url ? undefined : first?.url;
  const [shown, setShown] = useState(Boolean(url));
  const hidePoster = useCallback(() => {
    const image = new window.Image();
    image.src = url ?? '';
    // Wait for the (already cached) image to decode so the swap never flashes.
    Promise.resolve(image.decode?.())
      .catch(() => undefined)
      .then(() => setShown(false));
  }, [url]);
  return { posterUrl: shown ? url : undefined, hidePoster };
}

function ImageSlide({
  image,
  product,
  index,
  objectFit,
  lightboxReady,
  onNativeOpen,
  onRatio,
  zoom = false,
}: {
  image: ProductImage;
  product: Product;
  index: number;
  objectFit: 'cover' | 'contain';
  lightboxReady: RefObject<boolean>;
  onNativeOpen: (image: ProductImage) => boolean;
  onRatio?: (ratio: number) => void;
  zoom?: boolean;
}) {
  const { t } = useTranslation();

  if (image.three_d_image_url) {
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: model-viewer is an interactive web component.
      <model-viewer
        style={{ minHeight: '500px' }}
        className="swiper-slide model-entry w-full h-full"
        loading="lazy"
        camera-controls
        touch-action="pan-y"
        auto-rotate
        poster={image.url || undefined}
        src={image.three_d_image_url}
        shadow-intensity="1"
        alt={image.alt}
        onClick={() => onNativeOpen(image)}
      ></model-viewer>
    );
  }

  return (
    <a
      data-fslightbox={`product_${product.id}`}
      data-img-id={image.id}
      data-slid-index={index}
      {...(image.video_url ? { 'data-video-src': image.video_url } : {})}
      data-caption={image.alt}
      data-infinite="false"
      data-type={image.video_type ?? (image.video_url ? 'youtube' : 'image')}
      href={image.video_url || image.url}
      // Capture runs before fsLightbox's own `onclick`, so the native app's gallery wins.
      onClickCapture={(event) => {
        if (!onNativeOpen(image)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      // Until fsLightbox has loaded, the bare href would leave the page for the file.
      onClick={(event) => {
        if (!lightboxReady.current) event.preventDefault();
      }}
      aria-label={`${image.video_url ? t('pages.products.play_video', 'Play video') : t('kamui.product.fullscreen', 'Full screen')}: ${image.alt || product.name} (${index + 1})`}
      className={`swiper-slide magnify-wrapper product-gallery__slide${image.video_url ? ' video-entry' : ''}`}
      // `imageZoom`: the magnified image follows a mouse pointer (CSS variables only).
      onPointerMove={
        zoom && !image.video_url
          ? (event) => {
              if (event.pointerType !== 'mouse') return;
              const box = event.currentTarget.getBoundingClientRect();
              const x = ((event.clientX - box.left) / Math.max(1, box.width)) * 100;
              const y = ((event.clientY - box.top) / Math.max(1, box.height)) * 100;
              event.currentTarget.style.setProperty('--zoom-x', `${x}%`);
              event.currentTarget.style.setProperty('--zoom-y', `${y}%`);
            }
          : undefined
      }
    >
      <div className="product-gallery__frame">
        <Image
          id={String(image.id)}
          src={image.url}
          alt={image.alt || product.name}
          className="h-full w-full"
          objectFit={objectFit}
          priority={index === 0}
          noWrapper
          onLoad={(event) => {
            const picture = event?.currentTarget as HTMLImageElement | undefined;
            if (picture?.naturalHeight) onRatio?.(picture.naturalWidth / picture.naturalHeight);
          }}
        />
      </div>
      {!image.video_url && (
        <span className="product-gallery__full" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
          {t('kamui.product.fullscreen', 'Full screen')}
        </span>
      )}
    </a>
  );
}

function ThumbSlide({ image, index }: { image: ProductImage; index: number }) {
  return (
    <div
      className={`product-gallery__thumb${image.video_url ? ' video-entry' : ''}${image.three_d_image_url ? ' model-entry' : ''}`}
      data-caption={image.alt}
    >
      <Image
        src={image.url}
        alt={image.alt || ''}
        className="h-full w-full"
        objectFit="contain"
        title={image.alt}
        priority={index < 5}
        noWrapper
      />
    </div>
  );
}
