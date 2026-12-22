import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type SyntheticEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { ProductCard as EngineProductCard } from '@salla.sa/twilight-theme-engine/product';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { registerNativeBookingHook } from '../../lib/nativeBooking';
import { imageShape, urlImageShape, withImageFallback, type ImageShape } from '../../lib/productImage';
import { cardAttrs, discountPercent } from '../../lib/theme/kamuiProductSettings';
import { useSpecularLight } from '../../hooks/useMotionSystem';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import { WishlistHeartButton } from './WishlistHeartButton';

type ProductCardProps = ComponentProps<typeof EngineProductCard>;

/**
 * The engine `ProductCard` in the Kamui look (`06-kamui/cards.scss`). The wrapper has no box
 * of its own (`display: contents`); it carries what the styles need and the parts the engine
 * card lacks:
 *
 *  - `data-kamui-shape`: `wide` or `square`, from the size in Salla's image URL, so the picture
 *    has its frame before it loads (checked again once it has).
 *  - The heart, portalled into the picture's corner. The engine draws one there too, but
 *    without a pressed state or product id (wishlist apps look for it), so the styles hide that
 *    one. A portal, not `appendChild`: a moved engine node breaks React when it unmounts.
 *  - `--kamui-sold-out`: the translated words the styles print over a sold-out picture.
 *  - The placeholder picture for a product with no photo (the engine renders nothing).
 *
 * Theme Editor settings (`lib/theme/kamuiProductSettings.ts`) arrive as `data-kamui-*`
 * attributes and `--kamui-price-color`; a default value adds nothing. Without the add button
 * the engine drops the card's footer, and a row card's heart with it: it gets its own footer.
 *
 * Inside the Salla app, a booking product's "Book now" fires `mobile::booking.open` instead of
 * opening the booking page (`lib/nativeBooking.ts`).
 */
export function ProductCard(props: ProductCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [heartEl, setHeartEl] = useState<HTMLElement | null>(null);
  const [saleEl, setSaleEl] = useState<HTMLElement | null>(null);
  const { t } = useTranslation();
  const { card, price } = useKamuiProductSettings();
  const onPointerMove = useSpecularLight('.s-product-card-entry');
  const { product, isPlaceholder } = useMemo(
    () => withImageFallback(props.product),
    [props.product]
  );

  const url = product.image?.url ?? '';
  const [loaded, setLoaded] = useState<{ url: string; shape?: ImageShape }>({ url: '' });
  const shape = loaded.url === url ? loaded.shape : urlImageShape(url);

  // Only drop the add button the merchant switched off; a caller's own
  // `withoutAddButton` keeps its old meaning (no footer at all).
  const hideAdd = !card.showAddButton && !props.withoutAddButton;
  const percent = price.showDiscountPercent ? discountPercent(props.product) : null;
  const attrs = cardAttrs(card, price);

  useEffect(() => {
    registerNativeBookingHook();
    const root = ref.current;
    if (!root) return;

    // Parts of the card mount late (the add button is deferred) or change with its layout.
    const sync = () => {
      root.querySelectorAll<HTMLElement>('salla-add-product-button').forEach((el) => {
        el.setAttribute('fill', 'solid');
        el.setAttribute('loader-position', 'center');
      });
      setSaleEl(root.querySelector<HTMLElement>('.s-product-card-sale-price'));
      const picture = root.querySelector<HTMLElement>('.s-product-card-vertical .s-product-card-image');
      setHeartEl(
        picture ?? (hideAdd ? root.querySelector<HTMLElement>('.s-product-card-content') : null)
      );
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hideAdd]);

  const measure = (img: HTMLImageElement) => setLoaded({ url, shape: imageShape(img) });
  useEffect(() => {
    // A picture that finished before React took over fires no `load` event.
    const img = ref.current?.querySelector<HTMLImageElement>('.s-product-card-image img');
    if (img?.complete && img.naturalWidth) measure(img);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per picture
  }, [url]);
  const onLoadCapture = (event: SyntheticEvent) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.closest('.s-product-card-image')) measure(img);
  };

  const style: CSSProperties & Record<`--${string}`, string> = {
    display: 'contents',
    ...attrs.style,
  };
  if (props.product.is_out_of_stock) {
    style['--kamui-sold-out'] = JSON.stringify(t('pages.products.out_of_stock', 'Out of Stock'));
  }

  return (
    <div
      ref={ref}
      {...attrs}
      style={style}
      data-kamui-shape={shape}
      data-image-placeholder={isPlaceholder ? 'true' : undefined}
      data-kamui-preorder={props.product?.preorder?.label ? 'true' : undefined}
      onPointerMove={onPointerMove}
      onLoadCapture={onLoadCapture}
    >
      <EngineProductCard
        {...props}
        product={product}
        withoutAddButton={props.withoutAddButton || hideAdd}
      />
      {heartEl &&
        card.showWishlist &&
        createPortal(
          // List responses send the id as a numeric string; the wishlist holds numbers.
          <CardHeart productId={Number(props.product.id)} />,
          heartEl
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

function CardHeart({ productId }: { productId: number }) {
  const { t } = useTranslation();
  const wishlist = useWishlist();
  const saved = wishlist.has(productId);

  return (
    <div className="kamui-card-heart">
      <WishlistHeartButton
        productId={productId}
        ariaLabel={t('pages.wishlist.toggle', 'Add or remove to wishlist')}
        pressed={saved}
        className={`s-product-card-wishlist-btn animated ${saved ? 's-product-card-wishlist-added pulse-anime' : 'not-added un-favorited'}`}
        onClick={() => wishlist.toggle(productId)}
      />
    </div>
  );
}
