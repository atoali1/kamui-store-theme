import { useRef, useState, type MouseEvent } from 'react';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { HookName } from '@salla.sa/twilight-theme-engine/types/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { Link, Image } from '@salla.sa/twilight-theme-engine/common';
import { formatSallaPlural } from '@salla.sa/twilight-theme-engine/utils';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { SallaRatingStars } from '@salla.sa/twilight-components-react/rating-stars';
import { SallaSocialShare } from '@salla.sa/twilight-components-react/social-share';
import { SallaInstallment } from '@salla.sa/twilight-components-react/installment';
import { useHydrated } from '../../hooks/useHydrated';
import { useMobileViewport } from '../../hooks/useMobileViewport';
import { usePriceBump } from '../../hooks/usePriceBump';
import { youtubeFacades } from '../../lib/descriptionVideos';
import { discountPercent } from '../../lib/theme/kamuiProductSettings';
import { PriceText } from './PriceText';
import { ProductMetadata } from './ProductMetadata';
import { WishlistHeartButton } from './WishlistHeartButton';

/** Optional blocks the merchant can hide from the Theme Editor (all shown by default). */
export interface ProductDetailsVisibility {
  rating?: boolean;
  share?: boolean;
  wishlist?: boolean;
  description?: boolean;
  /** The SKU and barcode rows. */
  sku?: boolean;
  /** The metadata / specs block (mobile copy; the desktop one is in `ProductGallery`). */
  specs?: boolean;
}

interface ProductDetailsProps {
  /** The product as the page loaded it. */
  product: Product;
  /** The same product with the price, SKU and stock of the chosen options (`useProduct`). */
  live?: Product;
  /** `kamui_pdp_show_*` switches; anything left out stays shown. */
  show?: ProductDetailsVisibility;
  /** `kamui_show_discount_percent`: a "-N%" chip beside a sale price. */
  showDiscountPercent?: boolean;
}

/** Only the merchant's own words earn the green "instant delivery" pill. */
const INSTANT_DELIVERY = /تسليم\s*فوري|instant\s*delivery/i;

/**
 * Theme fork of the engine `ProductDetails`: the top of the product card, before the form.
 *
 * Differs from the engine version: the subtitle is a green pill when it promises instant
 * delivery (quiet text otherwise), share and wishlist sit beside it, and there is one live
 * price, in its own box with the saving. The counters, SKU, barcode and branch rows are panels.
 * What comes after the form is in {@link ProductAbout}. The Theme Editor can hide the optional
 * blocks (`show`) and add a discount percentage worked out from Salla's own prices
 * (`showDiscountPercent`). Styles: `06-kamui/product.scss`. Upgrade notes: `FORKS.md`.
 */
export function ProductDetails({
  product,
  live = product,
  show = {},
  showDiscountPercent = false,
}: ProductDetailsProps) {
  const { t } = useTranslation();
  const visible = (key: keyof ProductDetailsVisibility) => show[key] !== false;
  const instant = INSTANT_DELIVERY.test(product.subtitle ?? '');

  // Context for all product hooks - contains product data
  const productHookContext = { product };

  return (
    <>
      <HookSlot name={HookName.PRODUCT_DESCRIPTION_START} context={productHookContext} />

      {(instant || visible('share') || visible('wishlist')) && (
        <div className="product-details__top">
          {instant && <span className="product-details__instant">{product.subtitle}</span>}
          {(visible('share') || visible('wishlist')) && (
            <div className="product-details__title-actions">
              {visible('share') && (
                <SallaSocialShare
                  className="product-details__share"
                  platforms="copy_link,twitter,whatsapp"
                  aria-label={t('blocks.header.share', 'Share')}
                />
              )}
              {/* On phones the heart is in the gallery (`ProductGallery`). */}
              {visible('wishlist') && <TitleWishlistButton productId={Number(product.id)} />}
            </div>
          )}
        </div>
      )}

      {product.brand?.name && (
        <div className="product-brand">
          <Link className="brand-logo" to={product.brand.url || '#'} title={product.brand.name}>
            <Image
              className="max-h-full"
              objectFit="contain"
              src={product.brand.logo}
              title={product.brand.name}
              alt={product.brand.name}
              aspectRatio="1/1"
            />
          </Link>
        </div>
      )}

      <h1 className="product-details__title">{product.name}</h1>
      {product.subtitle && !instant && (
        <p className="product-details__subtitle">{product.subtitle}</p>
      )}

      {product.rating && visible('rating') && (
        <div className="product-details__rating">
          <SallaRatingStars value={product.rating.stars} reviews={product.rating.count} />
        </div>
      )}

      <ProductPrice product={product} live={live} showDiscountPercent={showDiscountPercent} />

      {product.is_taxable && (
        <small className="product-details__tax">{t('pages.products.tax_included')}</small>
      )}

      <ProductQuantityInfo product={product} />

      {live.sku && visible('sku') && (
        <div className="product-panel product-panel__row">
          <span className="product-panel__label">
            <i className="sicon-barcode" aria-hidden="true" />
            {t('pages.products.sku')}
          </span>
          <span className="text-unicode">{live.sku}</span>
        </div>
      )}

      {live.barcode && visible('sku') && (
        <div className="product-panel product-panel__row">
          <span className="product-panel__label">
            <i className="sicon-barcode" aria-hidden="true" />
            {t('pages.products.barcode')}
          </span>
          <span className="text-unicode">{live.barcode}</span>
        </div>
      )}

      {product.show_availability && (
        <section className="product-panel product-panel__row">
          <span className="product-panel__label">
            <i className="sicon-location" aria-hidden="true" />
            {t('pages.products.availability')}
          </span>
          {/* A button, not `href="#!"`: it opens the branch picker and leaves the URL
              and history alone. `with-arrow` turns the arrow to the right in LTR (`ltr.scss`). */}
          <button
            type="button"
            onClick={() =>
              window.salla?.event?.dispatch('scopes::open', {
                mode: 'availability',
                product_id: String(product.id),
              })
            }
            className="product-panel__action with-arrow"
          >
            <span>{t('pages.products.select_branch')}</span>
            <span className="sicon-keyboard_arrow_left" aria-hidden="true" />
          </button>
        </section>
      )}

      <HookSlot name={HookName.PRODUCT_DESCRIPTION} context={productHookContext} />

      <SallaInstallment
        price={String(
          typeof product.base_currency_price === 'object'
            ? product.base_currency_price.amount
            : product.base_currency_price
        )}
      />
    </>
  );
}

/** What follows the buy buttons in the product card: description, phone specs and tags. */
export function ProductAbout({
  product,
  showTags = true,
  show = {},
}: {
  product: Product;
  showTags?: boolean;
  show?: ProductDetailsVisibility;
}) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const isMobile = useMobileViewport();

  return (
    <>
      {show.description !== false && <ProductDescription product={product} />}

      {/* Metadata / specs — mobile only. On `md`+ it renders under the gallery
          slider instead (`ProductGallery`) — same hydration-gated mounting
          there, so together the two never run two `<SallaMetadata>` instances
          at once past first paint; see the comment on that copy. */}
      {product.has_metadata && show.specs !== false && (!hydrated || isMobile) && (
        <ProductMetadata className="md:hidden" />
      )}

      {!!product.tags?.length && showTags && (
        <ul className="product-tags" aria-label={t('kamui.product.tags')}>
          {product.tags.map((tag) => (
            <li key={tag.name}>
              <Link to={tag.url}>{tag.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TitleWishlistButton({ productId }: { productId: number }) {
  const { t } = useTranslation();
  const wishlist = useWishlist();

  return (
    <WishlistHeartButton
      productId={productId}
      pressed={wishlist.has(productId)}
      className={`btn--wishlist ${wishlist.has(productId) ? 'is-added' : 'not-added'}`}
      onClick={() => window.salla?.wishlist.toggle(productId)}
      ariaLabel={t('pages.products.add_to_wishlist', 'Add to wishlist')}
    />
  );
}

/**
 * The price box: the live price of the chosen options, the old price and the saving. A choice
 * Salla has no price for shows only "out of stock"; a product that was sold out from the start
 * keeps its price beside it.
 */
function ProductPrice({
  product,
  live,
  showDiscountPercent,
}: {
  product: Product;
  live: Product;
  showDiscountPercent: boolean;
}) {
  const { t } = useTranslation();
  const bump = usePriceBump(live.sale_price, live.price, live.regular_price, live.starting_price);
  const noPrice = live.is_out_of_stock && !product.is_out_of_stock;
  const now = live.is_on_sale ? live.sale_price : (live.starting_price ?? live.price);
  const saved = live.is_on_sale
    ? Math.round((Number(live.regular_price) - Number(live.sale_price)) * 100) / 100
    : 0;
  const percent = showDiscountPercent ? discountPercent(live) : null;

  return (
    <div className="product-price" aria-live="polite">
      {!noPrice && (
        <>
          {live.starting_price && !live.is_on_sale && (
            <span className="product-price__label">{t('pages.products.starting_price')}</span>
          )}
          <p key={bump} className={`product-price__now${bump ? ' price-bump' : ''}`}>
            <PriceText value={now} currency={live.currency} />
          </p>
          {live.is_on_sale && (
            <del className="product-price__old">
              <PriceText value={live.regular_price} currency={live.currency} />
            </del>
          )}
          {saved > 0 && (
            <span className="product-price__save">
              {t('kamui.product.save')} <PriceText value={saved} currency={live.currency} />
            </span>
          )}
          {percent !== null && (
            <span className="kamui-card-discount product-price__discount">
              <bdi dir="ltr">-{percent}%</bdi>
            </span>
          )}
        </>
      )}
      {live.is_out_of_stock && (
        <span className="out-of-stock">{t('pages.products.out_of_stock')}</span>
      )}
    </div>
  );
}

/** An `<iframe>` start tag; quoted values may hold `>`. */
const IFRAME_TAG = /<iframe\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

/** Embedded players (YouTube, Vimeo, maps) load only when scrolled near, unless the merchant set `loading`. */
function lazyIframes(html: string): string {
  return html.replace(IFRAME_TAG, (tag) =>
    /\sloading\s*=/i.test(tag.replace(/"[^"]*"|'[^']*'/g, '""'))
      ? tag
      : tag.replace(/^<iframe/i, '<iframe loading="lazy"')
  );
}

function ProductDescription({ product }: { product: Product }) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  // YouTube videos the shopper pressed play on; the rest stay thumbnails.
  const [playingVideos, setPlayingVideos] = useState<ReadonlySet<number>>(() => new Set());

  if (!product.description) return null;

  const description = youtubeFacades(
    lazyIframes(product.description.replace(/&nbsp;/g, '\n')),
    playingVideos,
    t('pages.products.play_video', 'Play video')
  );

  // One listener for every thumbnail in the merchant's HTML.
  const playVideo = (event: MouseEvent<HTMLElement>) => {
    const facade = (event.target as Element).closest?.('[data-video-index]');
    if (!facade) return;
    const index = Number(facade.getAttribute('data-video-index'));
    setPlayingVideos((current) => new Set(current).add(index));
  };

  if (product.has_read_more) {
    return (
      <div className="product__description">
        <article
          ref={articleRef}
          className="article article--main relative overflow-hidden focus:outline-none"
          id="more-content"
          tabIndex={-1}
          style={{ maxHeight: isExpanded ? 'none' : '5.5rem' }}
          onClick={playVideo}
          dangerouslySetInnerHTML={{ __html: description }}
        />
        {/* Fades out once used, so it is also `inert`; focus moves to the text it revealed
            rather than dropping to the top of the page. */}
        <button
          type="button"
          id="btn-show-more"
          aria-expanded={isExpanded}
          aria-controls="more-content"
          inert={isExpanded}
          className={`link--primary product__read-more${isExpanded ? ' is-expanded' : ''}`}
          onClick={() => {
            setIsExpanded(true);
            articleRef.current?.focus({ preventScroll: true });
          }}
        >
          {t('pages.products.read_more')}
        </button>
      </div>
    );
  }

  return (
    <div className="product__description">
      <article
        className="article--main"
        onClick={playVideo}
        dangerouslySetInnerHTML={{ __html: description }}
      />
    </div>
  );
}

function ProductQuantityInfo({ product }: { product: Product }) {
  const { t } = useTranslation();
  // Like Twig's `{% if product.sold_quantity or product.can_show_remained_quantity %}`:
  // a product that sold 0 has nothing to show either, and the `mb-5` box would be an empty gap.
  if (!((product.sold_quantity ?? 0) > 0) && !product.can_show_remained_quantity) {
    return null;
  }

  return (
    <div className="product-counters">
      {(product.sold_quantity ?? 0) > 0 && (
        <span className="product-counters__sold">
          <i className="sicon-fire" aria-hidden="true" /> {t('pages.products.sold')}{' '}
          {/* Salla ships `sold_times` in Laravel plural format; resolve it for the count. */}
          <span>{formatSallaPlural(t('pages.products.sold_times'), product.sold_quantity!)}</span>
        </span>
      )}
      {product.can_show_remained_quantity &&
        ((product.quantity ?? 0) > 0 ? (
          <span className="product-counters__stock">
            {t('blocks.product.in_stock')} ({product.quantity})
          </span>
        ) : (
          <span className="product-counters__left">
            <i className="sicon-box-bankers" aria-hidden="true" /> {t('pages.products.remained')}{' '}
            <span>{product.quantity ?? 0}</span>
          </span>
        ))}
    </div>
  );
}
