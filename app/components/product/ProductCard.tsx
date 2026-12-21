import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { ProductCard as EngineProductCard } from '@salla.sa/twilight-theme-engine/product';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { registerNativeBookingHook } from '../../lib/nativeBooking';
import { withImageFallback } from '../../lib/productImage';
import { cardAttrs, discountPercent } from '../../lib/theme/kamuiProductSettings';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import { WishlistHeartButton } from './WishlistHeartButton';

type ProductCardProps = ComponentProps<typeof EngineProductCard>;

/**
 * Thin wrapper over the engine `ProductCard`.
 *
 * After mount (and whenever the lazily-hydrated bits appear):
 *  - sets `display: none` inline on a vertical card's own image-corner
 *    wishlist button (a plain style mutation on an existing node — safe,
 *    unlike moving it; see below), and portals a theme-owned wishlist button
 *    into `.s-product-card-content-footer` instead. Hiding it inline rather
 *    than only through `04-components/product.scss` keeps this component
 *    correct on its own — that stylesheet's rule hides it too, from the
 *    first paint.
 *  - The engine's button is a React-owned node; physically moving it there
 *    with `appendChild` (the previous approach) left React still tracking it
 *    as a child of the image container, so on unmount (e.g. navigating away)
 *    React tried to `removeChild` it from a parent it was no longer inside,
 *    throwing `NotFoundError`. A portal keeps this button fully React-managed
 *    at its real DOM location instead.
 *  - sets `loader-position="center"` on the add-to-cart button (grid + list).
 * A product with no photo shows the theme's placeholder, as the Twig card does
 * (the engine `Image` renders nothing without a `src`).
 * Inside the Salla app, a booking product's "Book now" fires `mobile::booking.open`
 * instead of opening the booking page (`lib/nativeBooking.ts`).
 *
 * Theme Editor settings (`lib/theme/kamuiProductSettings.ts`), all appearance only:
 *  - the card style / image fit / radius / price colour / discount badge / old
 *    price reach the CSS as `data-kamui-*` attributes and `--kamui-price-color`
 *    on this wrapper (`04-components/kamui-settings-product.scss`); a default
 *    value adds nothing, so an unconfigured store renders exactly as before.
 *  - `kamui_card_show_wishlist` off: no footer heart (the CSS hides the engine's
 *    own heart on the list layout).
 *  - `kamui_card_show_add_button` off: the engine card renders `withoutAddButton`;
 *    the heart then gets a footer of its own at the end of the card content.
 *  - `kamui_show_discount_percent` on: a "-N%" chip next to the sale price,
 *    worked out from Salla's `regular_price` and `sale_price`.
 * Styling: `04-components/product.scss`.
 */
export function ProductCard(props: ProductCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);
  const [saleEl, setSaleEl] = useState<HTMLElement | null>(null);
  const { card, price } = useKamuiProductSettings();
  const { product, isPlaceholder } = useMemo(
    () => withImageFallback(props.product),
    [props.product]
  );

  // Only drop the add button the merchant switched off; a caller's own
  // `withoutAddButton` keeps its old meaning (no footer at all).
  const hideAdd = !card.showAddButton && !props.withoutAddButton;
  const percent = price.showDiscountPercent ? discountPercent(props.product) : null;
  const attrs = cardAttrs(card, price);

  useEffect(() => {
    registerNativeBookingHook();
    const root = ref.current;
    if (!root) return;

    const sync = () => {
      root.querySelectorAll<HTMLElement>('salla-add-product-button').forEach((el) => {
        // engine ships the card button fill="outline"; make it solid + centre its spinner
        el.setAttribute('fill', 'solid');
        el.setAttribute('loader-position', 'center');
      });

      setSaleEl(root.querySelector<HTMLElement>('.s-product-card-sale-price'));

      if (hideAdd) {
        // No engine footer: the heart goes at the end of the card content instead,
        // for every layout (the list card's own heart lived in that footer too).
        setFooterEl(root.querySelector<HTMLElement>('.s-product-card-content'));
      }

      const vertical = root.querySelector<HTMLElement>('.s-product-card-vertical');
      if (!vertical) {
        if (!hideAdd) setFooterEl(null);
        return;
      }

      const originalWishlistBtn = vertical.querySelector<HTMLElement>(
        '.s-product-card-image .s-product-card-wishlist-btn'
      );
      if (originalWishlistBtn) originalWishlistBtn.style.display = 'none';

      if (!hideAdd) {
        setFooterEl(vertical.querySelector<HTMLElement>('.s-product-card-content-footer'));
      }
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hideAdd]);

  // List responses send the id as a numeric string; the wishlist holds numbers.
  const wishlistButton = <FooterWishlistButton productId={Number(props.product.id)} />;

  return (
    <div
      ref={ref}
      {...attrs}
      style={{ display: 'contents', ...attrs.style }}
      data-image-placeholder={isPlaceholder ? 'true' : undefined}
      data-kamui-preorder={props.product?.preorder?.label ? 'true' : undefined}
    >
      <EngineProductCard
        {...props}
        product={product}
        withoutAddButton={props.withoutAddButton || hideAdd}
      />
      {footerEl &&
        card.showWishlist &&
        createPortal(
          hideAdd ? (
            <div className="s-product-card-content-footer kamui-card-footer--wishlist">
              {wishlistButton}
            </div>
          ) : (
            wishlistButton
          ),
          footerEl
        )}
      {saleEl &&
        percent !== null &&
        createPortal(
          <span className="kamui-card-discount" aria-label={`-${percent}%`}>
            <bdi dir="ltr">-{percent}%</bdi>
          </span>,
          saleEl
        )}
    </div>
  );
}

/** Same button the engine renders for `horizontal`/`fullImage` layouts
 * (`ProductCardContent`, theme-engine) — reused here for `vertical`, which
 * the engine only ever places in the image corner. */
function FooterWishlistButton({ productId }: { productId: number }) {
  const { t } = useTranslation();
  const wishlist = useWishlist();
  const inWishlist = wishlist.has(productId);

  return (
    <WishlistHeartButton
      productId={productId}
      ariaLabel={t('pages.wishlist.toggle', 'Add or remove to wishlist')}
      pressed={inWishlist}
      className={`s-product-card-wishlist-btn animated ${inWishlist ? 's-product-card-wishlist-added pulse-anime' : 'not-added un-favorited'}`}
      onClick={() => wishlist.toggle(productId)}
    />
  );
}
