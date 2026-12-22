import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Cart, Money } from '@salla.sa/twilight-theme-engine/types';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { useBottomInset } from '@salla.sa/twilight-theme-engine/hooks/useBottomInset';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { stripUnsafeHtml } from '@salla.sa/twilight-theme-engine/utils';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { SallaCartCoupons } from '@salla.sa/twilight-components-react/cart-coupons';
import { SallaGifting } from '@salla.sa/twilight-components-react/gifting';
import { SallaLoyalty } from '@salla.sa/twilight-components-react/loyalty';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { SallaTieredOffer } from '@salla.sa/twilight-components-react/tiered-offer';
import { ChevronDownIcon } from '../icons';
import { cartEditsSettled } from './cartEdits';

type Amount = number | string | Money | null | undefined;

/** Fields the cart API sends that the engine's `Cart` type does not list. */
type FullCart = Cart & {
  cashback_amount?: Amount;
  service_fees?: {
    title?: string;
    description?: string | null;
    amount?: Amount;
    min_amount?: Amount;
    max_amount?: Amount;
  }[];
};

interface CartSummaryProps {
  cart: Cart;
  /** The store's own setting: without it Salla refuses coupons. */
  couponsEnabled?: boolean;
  loyaltyPoints?: number;
}

const amountOf = (value: Amount): number =>
  Number(value && typeof value === 'object' ? value.amount : value) || 0;

/** After one of these the shopper stays on the cart page, so the checkout button is freed. */
const STAYED_EVENTS = ['login::open', 'cart::submit.failed'];

/** Every item's fields, then Salla's own check of its product options. */
async function cartFormsValid(): Promise<boolean> {
  const forms = [...document.querySelectorAll<HTMLFormElement>('form[id^="item-"]')];
  if (!forms.every((form) => form.reportValidity())) return false;
  for (const form of forms) {
    const options = form.querySelector<
      HTMLElement & { reportValidity?: () => boolean | Promise<boolean> }
    >('salla-product-options');
    if (options?.reportValidity && !(await options.reportValidity())) return false;
  }
  return true;
}

/**
 * The column beside the cart items: free shipping, loyalty, gifting and coupons when the store has
 * them, then the order summary. Below 1024px the summary is a bar fixed to the bottom of the
 * screen, whose rows open above it. Theme fork of the engine `CartSummary`, upgrade notes: `FORKS.md`.
 */
export function CartSummary({ cart, couponsEnabled = false, loyaltyPoints }: CartSummaryProps) {
  const { t } = useTranslation();
  const { loyalty, gift } = cart;

  return (
    <div className="cart-page__side">
      <HookSlot name="cart:summary.start" />
      {cart.free_shipping_bar && <FreeShipping bar={cart.free_shipping_bar} />}

      {loyalty && !!loyaltyPoints && (
        <div className="cart-card">
          <SallaLoyalty
            customerPoints={loyaltyPoints}
            prizePoints={loyalty.prize.points}
            prizeTitle={loyalty.prize.title}
          />
        </div>
      )}

      {gift?.enabled && (
        <div id="cart-gifting" className="cart-card">
          <SallaGifting
            id="salla-gifting"
            widgetTitle={t('pages.cart.gift_widget_title', 'Send as a gift')}
            widgetSubtitle={gift.text}
            {...(gift.type ? { [`${gift.type}Products`]: true } : {})}
            vertical
          />
        </div>
      )}

      {couponsEnabled && (
        <div className="cart-card">
          <SallaCartCoupons />
        </div>
      )}

      <div className="cart-page__sticky">
        <OrderSummary cart={cart} />
        <div className="cart-page__payments">
          <SallaPayments />
        </div>
        <HookSlot name="cart:summary.end" />
        <SallaTieredOffer />
      </div>
    </div>
  );
}

function OrderSummary({ cart }: { cart: FullCart }) {
  const { t } = useTranslation();
  const { format } = useMoney();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Tells app widgets (chat buttons…) how much room the fixed bar takes.
  const insetRef = useBottomInset<HTMLSpanElement>();

  // The button stays busy until the checkout page opens.
  useEffect(() => {
    if (!submitting) return;
    const stop = () => setSubmitting(false);
    const events = window.salla?.event;
    STAYED_EVENTS.forEach((name) => events?.on?.(name, stop));
    window.addEventListener('pageshow', stop);
    const timer = window.setTimeout(stop, 10_000);
    return () => {
      STAYED_EVENTS.forEach((name) => events?.off?.(name, stop));
      window.removeEventListener('pageshow', stop);
      window.clearTimeout(timer);
    };
  }, [submitting]);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await cartEditsSettled();
      if (!(await cartFormsValid())) {
        window.salla?.notify.error(window.salla.lang.get('common.messages.required_fields'));
        setSubmitting(false);
        return;
      }
      await window.salla?.cart.submit();
    } catch {
      // The SDK has already shown the reason.
      setSubmitting(false);
    }
  };

  const total = amountOf(cart.total);
  const tax = amountOf(cart.tax_amount);
  const discount = amountOf(cart.total_discount ?? cart.discount);
  const cashback = amountOf(cart.cashback_amount);
  const optionsTotal = amountOf(cart.options_total);

  return (
    <section
      className={`cart-card cart-summary${open ? ' is-open' : ''}`}
      aria-labelledby={`${id}-title`}
    >
      <div className="cart-summary__details" id={`${id}-details`}>
        <div className="cart-summary__details-inner">
          <h2 className="cart-summary__title" id={`${id}-title`}>
            {t('pages.cart.summary', 'Order Summary')}
          </h2>
          <dl className="cart-summary__rows">
            <Row
              id="sub-total"
              label={
                tax
                  ? t('pages.cart.items_total_without_tax', 'Items total (excl. tax)')
                  : t('pages.cart.items_total', 'Items total')
              }
            >
              {format(amountOf(cart.sub_total))}
            </Row>
            {(cart.options?.length > 0 || optionsTotal > 0) && (
              <Row
                id="cart-options-total"
                label={t('pages.cart.order_options_total', 'Options total')}
              >
                {format(optionsTotal)}
              </Row>
            )}
            {cart.service_fees?.map(
              (fee, index) =>
                amountOf(fee.amount) > 0 && (
                  <Row
                    key={index}
                    label={fee.title}
                    note={
                      <>
                        {fee.description}
                        {amountOf(fee.min_amount) > 0 && (
                          <span>
                            {t('pages.cart.minimum')} {format(amountOf(fee.min_amount))}
                          </span>
                        )}
                        {amountOf(fee.max_amount) > 0 && (
                          <span>
                            {t('pages.cart.up_to')} {format(amountOf(fee.max_amount))}
                          </span>
                        )}
                      </>
                    }
                  >
                    {format(amountOf(fee.amount))}
                  </Row>
                )
            )}
            {(cart.has_shipping || cart.real_shipping_cost > 0) && (
              <Row id="shipping-cost" label={t('pages.cart.shipping_cost', 'Shipping cost')}>
                {format(cart.free_shipping_bar?.has_free_shipping ? 0 : cart.real_shipping_cost)}
              </Row>
            )}
            {tax > 0 && (
              <Row id="tax-amount" label={t('pages.cart.VAT_tax_amount', 'VAT')}>
                {format(tax)}
              </Row>
            )}
            {discount > 0 && (
              <Row id="total-discount" label={t('pages.cart.discount', 'Discount')} isDiscount>
                − {format(discount)}
              </Row>
            )}
          </dl>
        </div>
      </div>

      <div className="cart-summary__bar">
        <div className="cart-summary__total">
          <span className="cart-summary__total-label">
            {t('pages.cart.final_total', 'Total')}{' '}
            <small>
              {t('pages.cart.items_with_count', '(:count items)').replace(
                ':count',
                String(cart.count ?? cart.items.length)
              )}
            </small>
            {tax > 0 && (
              <small className="cart-summary__taxed">
                {t('pages.cart.prices_taxed', 'Prices include tax')}
              </small>
            )}
          </span>
          <span className="cart-summary__amount">
            {discount > 0 && <s>{format(total + discount)}</s>}
            <b data-cart-total>{format(total)}</b>
          </span>
          <button
            type="button"
            className="cart-summary__toggle"
            aria-expanded={open}
            aria-controls={`${id}-details`}
            aria-label={
              open
                ? t('pages.cart.close_summary', 'Close the order summary')
                : t('pages.cart.open_summary', 'Show the order summary')
            }
            onClick={() => setOpen(!open)}
          >
            <ChevronDownIcon aria-hidden="true" />
          </button>
        </div>

        {(discount > 0 || cashback > 0) && (
          <p className="cart-summary__saved">
            {discount > 0 && (
              <span>
                {t('pages.cart.saved', 'You saved')} {format(discount)}
              </span>
            )}
            {cashback > 0 && (
              <span>
                {format(cashback)} {t('pages.checkout.cashback', 'Cashback')}
              </span>
            )}
          </p>
        )}

        <div className="cart-submit-wrap">
          <HookSlot name="cart:submit.start" />
          <SallaButton
            id="cart-submit"
            width="wide"
            loaderPosition="center"
            loading={submitting}
            onClick={handleSubmit}
          >
            {t('pages.cart.complete_order', 'Complete Order')}
          </SallaButton>
          <HookSlot name="cart:submit.end" />
        </div>

        <span ref={insetRef} className="cart-summary__inset" aria-hidden="true" />
      </div>
    </section>
  );
}

function Row({
  id,
  label,
  note,
  isDiscount = false,
  children,
}: {
  id?: string;
  label: ReactNode;
  note?: ReactNode;
  isDiscount?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`cart-summary__row${isDiscount ? ' is-discount' : ''}`}>
      <dt>
        {label}
        {note && <small>{note}</small>}
      </dt>
      <dd id={id}>{children}</dd>
    </div>
  );
}

function FreeShipping({ bar }: { bar: NonNullable<Cart['free_shipping_bar']> }) {
  const { t } = useTranslation();
  const isFree = bar.has_free_shipping;
  const money = (window.salla as { money?: (amount: number) => string } | undefined)?.money;
  // Salla's sentence holds markup of its own, and the amount goes inside it.
  const message = isFree
    ? t('pages.cart.has_free_shipping', 'You have free shipping!')
    : t('pages.cart.free_shipping_alert', 'Add :amount more to get free shipping').replace(
        ':amount',
        money?.(bar.remaining) ?? String(bar.remaining)
      );

  return (
    <section className="cart-card cart-shipping" id="free-shipping">
      <i className="cart-shipping__icon sicon-shipping-fast" aria-hidden="true" />
      <div className="cart-shipping__text">
        <h2>{t('pages.cart.free_shipping', 'Free Shipping')}</h2>
        <p>
          <span
            id="free-shipping-msg"
            dangerouslySetInnerHTML={{ __html: stripUnsafeHtml(message) }}
          />
          {isFree && <span aria-hidden="true"> 🎉</span>}
        </p>
      </div>
      {!isFree && (
        <div className="cart-shipping__track" id="free-shipping-bar" aria-hidden="true">
          <span style={{ width: `${Math.min(100, Math.max(0, bar.percent))}%` }} />
        </div>
      )}
    </section>
  );
}
