import { useCallback, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SallaConditionalOffer } from '@salla.sa/twilight-components-react/conditional-offer';
import { SallaOffer } from '@salla.sa/twilight-components-react/offer';
import { HookSlot, usePageConfig } from '@salla.sa/twilight-theme-engine/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { Breadcrumb, Link } from '@salla.sa/twilight-theme-engine/common';
import { SeoCartWidget } from '@salla.sa/twilight-theme-engine/cart';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { loyalty } from '@salla.sa/twilight-theme-engine/api/loyalty';
import { cart } from '@salla.sa/twilight-theme-engine/api/cart';
import type { CartPageProps } from '@salla.sa/twilight-theme-engine/routes/cart';
import { ShoppingBagIcon } from '../icons';
import { CartItem } from './CartItem';
import { CartSkeleton } from './CartSkeleton';
import { CartSummary } from './CartSummary';

/** Where an empty cart sends the shopper: the store's discounted products. */
const PRODUCTS_URL = '/offers';

/** Whether a failed request was answered 404 (the engine's API client throws ky's `HTTPError`). */
function isNotFound(error: unknown): boolean {
  return (error as { response?: { status?: number } } | null)?.response?.status === 404;
}

/** The page when there is nothing to list: an empty cart, or a cart that did not load. */
function CartNotice({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="cart-notice">
      <span className="cart-notice__icon" aria-hidden="true">
        <ShoppingBagIcon />
      </span>
      <p className="cart-notice__title">{title}</p>
      <p className="cart-notice__hint">{hint}</p>
      {children}
    </section>
  );
}

/**
 * Theme fork of the engine `CartPage`: same data flow as upstream, with the store's own item cards
 * and summary, and an error state with a retry when the cart can't be loaded (upstream keeps its
 * skeleton up for good). A cart the API no longer knows (404) is dropped from the SDK and shown
 * empty. Upgrade notes: `FORKS.md`.
 */
function CartPageContent({ page }: CartPageProps) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // Tells the SDK this is the cart page on a direct load, so `<salla-product-options>`
  // pre-checks each item's selected option.
  usePageConfig(page);
  const { data: loyaltyPoints } = useQuery(loyalty.queries.points());

  const cartIdQuery = useQuery(cart.queries.currentId());
  const cartId = cartIdQuery.data;

  const cartQuery = useQuery({
    ...cart.queries.detail(cartId!),
    enabled: !!cartId,
  });
  const cartData = cartQuery.data;

  // Refetch after a row mutates its quantity / gets deleted — the SDK doesn't
  // push cart changes back into React, so item totals and the summary would
  // otherwise stay stale until a page reload.
  const refetchCart = useCallback(() => {
    if (cartId != null) {
      queryClient.invalidateQueries({ queryKey: cart.queries.detail(cartId).queryKey });
    }
  }, [cartId, queryClient]);

  // Belt-and-suspenders: also refetch on any SDK cart event that does fire.
  // Root on/off: onUpdated registers a wrapper that only offUpdated can remove.
  useEffect(() => {
    window.salla?.event?.on?.('cart::updated', refetchCart);
    return () => {
      window.salla?.event?.off?.('cart::updated', refetchCart);
    };
  }, [refetchCart]);

  // The SDK's cart id names a cart the API no longer has (`cart/<id>` answered 404).
  const cartGone = isNotFound(cartQuery.error);

  // Drop that cart from the SDK (its stored id and cookies), so the next add to
  // cart starts a new one instead of failing against the old id.
  useEffect(() => {
    if (!cartGone) return;
    // `reset` is on the SDK's cart, but not in the engine's `SallaCart` type.
    (window.salla?.cart as { reset?: () => void } | undefined)?.reset?.();
  }, [cartGone]);

  // A failed request leaves its data undefined, so without this the skeleton
  // stayed up for good (e.g. `cart/<id>` answering an error).
  const failed = cartIdQuery.isError || (cartQuery.isError && !cartGone);
  // The SDK knew of no cart, or the API no longer has it.
  const noCart = (cartIdQuery.isSuccess && cartId == null) || cartGone;

  if (failed) {
    return (
      <div className="container cart-page">
        <Breadcrumb page={page} />
        <CartNotice
          title={t('common.errors.error_occurred', 'Something went wrong')}
          hint={t('kamui.cart.error_hint')}
        >
          <button
            type="button"
            className="cart-notice__button"
            onClick={() => {
              if (cartIdQuery.isError) cartIdQuery.refetch();
              else cartQuery.refetch();
            }}
          >
            {t('common.elements.try_again', 'Try again')}
          </button>
        </CartNotice>
      </div>
    );
  }

  if (!noCart && (cartId == null || cartData === undefined)) {
    return <CartSkeleton />;
  }

  // No cart: it was already turned into an order, shown empty like Twig.
  if (noCart || !cartData || cartData.items.length === 0) {
    return (
      <div className="container cart-page">
        <Breadcrumb page={page} />
        <h1 className="sr-only">{t('common.titles.cart', 'Cart')}</h1>
        <CartNotice
          title={t('pages.cart.empty_cart', 'Your cart is empty')}
          hint={t('kamui.cart.empty_hint')}
        >
          <Link to={PRODUCTS_URL} className="cart-notice__button">
            {t('kamui.cart.browse_products')}
          </Link>
        </CartNotice>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      {/* Analytics — no visible UI, fires GTM checkout events */}
      <SeoCartWidget cart={cartData} />

      <Breadcrumb page={page} />
      <h1 className="sr-only">{t('common.titles.cart', 'Cart')}</h1>
      <SallaConditionalOffer />

      <HookSlot name="cart:start" />

      <div className="cart-page__layout">
        <div className="main-content cart-page__items">
          <HookSlot name="cart:items.start" context={{ cartItems: cartData.items }} />

          {cartData.items.map((item, index) => (
            <CartItem key={item.id} item={item} isFirst={index === 0} onMutated={refetchCart} />
          ))}

          {cartData.options?.length > 0 && (
            <div className="cart-options">
              {cartData.options.map((option) => (
                <form
                  key={option.id}
                  onChange={(e) => window.salla?.form.onChange('cart.updateItem', e)}
                  id={`item-${option.id}`}
                >
                  <input type="hidden" name="id" value={option.id} />
                  <input type="hidden" name="quantity" value={option.quantity} />
                  {option.options && option.options.length > 0 && (
                    // Raw element, like CartItem: the wrapper sets `options` too late and it renders empty.
                    <salla-product-options
                      key={JSON.stringify(option.options)}
                      options={JSON.stringify(option.options)}
                      product-id={option.id}
                    />
                  )}
                </form>
              ))}
            </div>
          )}

          <SallaOffer />
          <HookSlot name="cart:items.end" />
        </div>

        <CartSummary
          key={cartData.id}
          cart={cartData}
          couponsEnabled={store.settings?.cart?.apply_coupon_enabled}
          loyaltyPoints={loyaltyPoints ?? undefined}
        />
      </div>

      <HookSlot name="cart:end" />
    </div>
  );
}

export function CartPage(props: CartPageProps) {
  return <CartPageContent {...props} />;
}
