// The eager (non-deferred) Core exports: these are the form's essential controls. The deferred
// wrappers wait until they are on screen, and the pinned phone bar is only drawn once they load.
// They mount right after hydration (`useHydrated`): Salla's script can fill them before React reads
// the server's page, and React then rebuilds the whole page over the children it does not know.
import { SallaAddProductButtonCore as SallaAddProductButton } from '@salla.sa/twilight-components-react/add-product-button';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { SallaCountDown } from '@salla.sa/twilight-components-react/count-down';
import { SallaFileUpload } from '@salla.sa/twilight-components-react/file-upload';
import { SallaGifting } from '@salla.sa/twilight-components-react/gifting';
import { SallaMultipleBundleProduct } from '@salla.sa/twilight-components-react/multiple-bundle-product';
// Product options: the deferred wrapper's visibility-triggered hydration also races with the
// gallery's image layout shift and gets stuck on the skeleton, so options never appear.
import { SallaProductOptionsCore as SallaProductOptions } from '@salla.sa/twilight-components-react/product-options';
import { SallaProductSizeGuide } from '@salla.sa/twilight-components-react/product-size-guide';
import { SallaQuantityInputCore as SallaQuantityInput } from '@salla.sa/twilight-components-react/quantity-input';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { hapticImpact } from '@salla.sa/twilight-theme-engine/native-app';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHydrated } from '../../hooks/useHydrated';
import { ProductOptionsPanel, type PanelOption } from '../common/ProductOptionsPanel';
import { PriceText } from './PriceText';
import { withFirstChoice } from './productOptions';

/** The web component's `type="submit"` path skips its own loader, so drive the
    inner `<salla-button>` spinner by hand. */
type LoadableButton = HTMLElement & { load?: () => void; stop?: () => void };
const addButton = (form: HTMLFormElement | null): LoadableButton | null =>
  // Scoped to the add button: options render their own `salla-button`s (the map's
  // "pick location") earlier in the form, and the spinner would land on those.
  (form?.querySelector('salla-add-product-button salla-button') as LoadableButton | null) ?? null;

type ProductOptionsElement = HTMLElement & { validateAndScroll?: () => Promise<boolean> };

interface AddToCartFormProps {
  product: Product;
  stickyAddToCart?: boolean;
  giftingIntro?: string;
  formStartSlot?: ReactNode;
  formEndSlot?: ReactNode;
}

/** True when the click came from the buy-now widget (`<salla-mini-checkout-widget>`,
 *  a shadow-DOM element — hence `composedPath`, not `closest`). */
const isQuickBuyClick = (e: { nativeEvent: Event }) =>
  e.nativeEvent
    .composedPath()
    .some((node) => (node as HTMLElement).localName === 'salla-mini-checkout-widget');

// Forms whose buy-now widget was just clicked. The widget lives inside the product form and
// its click must never add the product to the cart, so the one submit that click can cause
// (it runs in the same task, right after the click) is dropped. The flag is cleared as soon
// as it has done that, or when the task ends — a later, deliberate add-to-cart press is
// never swallowed.
const quickBuyPending = new WeakSet<HTMLFormElement>();

const handleQuickBuyClick = (e: React.MouseEvent<HTMLFormElement>) => {
  if (!isQuickBuyClick(e)) return;
  const form = e.currentTarget;
  quickBuyPending.add(form);
  window.setTimeout(() => quickBuyPending.delete(form), 0);
};

const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  if (quickBuyPending.delete(e.currentTarget)) return;
  hapticImpact('medium');
  const btn = addButton(e.currentTarget);
  btn?.load?.();
  // Safety net: the cart events clear it on a real response; this covers a
  // silent validation bail (`salla.form.onSubmit` returns `false` either way).
  window.setTimeout(() => btn?.stop?.(), 8000);
  window.salla?.form.onSubmit('cart.addItem', e);
};

const handleChange = (e: React.FormEvent<HTMLFormElement>) => {
  const form = e.currentTarget;
  // Not reportValidity(): it focuses and scrolls to the first empty required option mid-edit.
  const isComplete = Array.from(form.elements).every(
    (el) => !(el as HTMLInputElement).willValidate || (el as HTMLInputElement).validity.valid
  );
  if (isComplete) {
    window.salla?.product?.getPrice(new FormData(form));
    return;
  }
  // A new quantity can't be priced yet: show the empty options, like the add-to-cart button.
  if ((e.target as Element).closest?.('salla-quantity-input')) {
    void form.querySelector<ProductOptionsElement>('salla-product-options')?.validateAndScroll?.();
  }
};

/** Weight line + a link that opens the size-guide modal. Renders nothing for a
 * product with neither. */
function WeightAndSizeGuideSection({ product }: { product: Product }) {
  const { t } = useTranslation();
  if (!product.weight && !product.has_size_guide) return null;

  return (
    <section className="product-panel">
      {product.weight && (
        <div className="product-panel__row">
          <span className="product-panel__label">
            <i className="sicon-luggage-cart" aria-hidden="true" />
            {t('pages.products.weight')}
          </span>
          <span className="product-weight">{product.weight}</span>
        </div>
      )}
      {product.has_size_guide && (
        <>
          <div className="product-panel__row">
            <span className="product-panel__label">
              <i className="sicon-pencil-ruler" aria-hidden="true" />
              {t('pages.products.size_guides')}
            </span>
            <SallaButton
              shape="link"
              color="primary"
              className="product-panel__action with-arrow"
              onClick={() => window.salla?.event?.dispatch('size-guide::open', String(product.id))}
            >
              {t('pages.products.show_size_guides')}
              <i className="sicon-keyboard_arrow_left"></i>
            </SallaButton>
          </div>
          <SallaProductSizeGuide />
        </>
      )}
    </section>
  );
}

/** The note / file-upload tabs and their collapse panels. Renders nothing for a
 * product with neither. A closed panel is only collapsed visually, so it is
 * also `inert`: Tab skips its field until the tab opens it. */
function AttachmentsSection({
  product,
  activeCollapse,
  onToggle,
}: {
  product: Product;
  activeCollapse: string | null;
  onToggle: (id: string) => void;
}) {
  const { t } = useTranslation();
  if (!product.can_add_note && !product.can_upload_file) return null;

  const noteId = `note_${product.id}`;
  const fileId = `file_${product.id}`;

  return (
    <section className="product-panel product-attachments">
      <div className="product-attachments__row">
        <b className="form-label">{t('pages.products.attachments')}</b>
        <div className="product-attachments__buttons">
          {product.can_add_note && (
            <button
              type="button"
              onClick={() => onToggle(noteId)}
              aria-expanded={activeCollapse === noteId}
              aria-controls={`${noteId}_panel`}
              className={`btn--collapse ${activeCollapse === noteId ? 'is-opened' : 'is-closed'}`}
            >
              <i className="sicon-chat-conversation-alt" aria-hidden="true" />
              {t('pages.products.add_note')}
            </button>
          )}
          {product.can_upload_file && (
            <button
              type="button"
              onClick={() => onToggle(fileId)}
              aria-expanded={activeCollapse === fileId}
              aria-controls={`${fileId}_panel`}
              className={`btn--collapse ${activeCollapse === fileId ? 'is-opened' : 'is-closed'}`}
            >
              <i className="sicon-paperclip" aria-hidden="true" />
              {t('pages.products.add_file')}
            </button>
          )}
        </div>
      </div>

      {product.can_add_note && (
        <div
          id={`${noteId}_panel`}
          inert={activeCollapse !== noteId}
          className={`collapse-content ${activeCollapse === noteId ? 'is-opened' : 'is-closed'}`}
        >
          <div>
            <textarea
              className="form-input"
              aria-label={t('pages.products.add_note')}
              placeholder={t('pages.products.notes_placeholder')}
              name="notes"
              rows={3}
              defaultValue={product.notes}
            ></textarea>
          </div>
        </div>
      )}

      {product.can_upload_file && (
        <div
          id={`${fileId}_panel`}
          inert={activeCollapse !== fileId}
          className={`collapse-content ${activeCollapse === fileId ? 'is-opened' : 'is-closed'}`}
        >
          <div>
            <SallaFileUpload
              accept="image/png, image/jpeg, image/jpg, image/gif, video/*, application/pdf"
              className="product-option-uploader"
            >
              <div className="product-option-uploader-placholder">
                <span className="product-option-uploader-placholder-icon">
                  <i className="sicon-camera"></i>
                </span>
                <p className="profile-filepond-placholder-text">
                  {t('common.uploader.drag_and_drop')}
                </p>
                <span className="filepond--label-action">{t('common.uploader.browse')}</span>
              </div>
            </SallaFileUpload>
          </div>
        </div>
      )}
    </section>
  );
}

/** The pinned phone bar's price, or "out of stock". A copy of the price box, so it is
 * hidden from screen readers and, off the bar, from everyone. */
function StickyPrice({ product }: { product: Product }) {
  const { t } = useTranslation();
  if (product.is_out_of_stock) {
    return (
      <div className="sticky-product-bar__price" aria-hidden="true">
        <span className="out-of-stock">{t('pages.products.out_of_stock')}</span>
      </div>
    );
  }
  const now = product.is_on_sale ? product.sale_price : (product.starting_price ?? product.price);
  return (
    <div
      className={`sticky-product-bar__price${Number(now) >= 1000 ? ' is-long' : ''}`}
      aria-hidden="true"
    >
      <span className="sticky-product-bar__label">
        {product.starting_price && !product.is_on_sale
          ? t('pages.products.starting_price')
          : t('kamui.product.price')}
      </span>
      <span className="total-price">
        <PriceText value={now} currency={product.currency} />
      </span>
    </div>
  );
}

/** A booking / hidden-quantity product always orders exactly one — post a
 * hidden `1` instead of the stepper. */
function StickyQuantityField({ product }: { product: Product }) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const max = product.max_quantity;
  // The loaded salla-quantity-input reads `name`/`max` from attributes; the wrapper sets properties.
  const quantityRef = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return;
      el.setAttribute('name', 'quantity');
      if (max) el.setAttribute('max', String(max));
      else el.removeAttribute('max');
    },
    [max]
  );

  if (product.is_hidden_quantity || product.type === 'booking') {
    return (
      <input type="hidden" value="1" name="quantity" aria-label={t('pages.products.quantity')} />
    );
  }

  if (!hydrated) return null;

  return (
    <SallaQuantityInput
      ref={quantityRef}
      max={product.max_quantity ?? undefined}
      value={1}
      name="quantity"
      aria-label={t('pages.products.quantity')}
    />
  );
}

/**
 * Quantity and the buy buttons. With `stickyAddToCart`, phones pin the price, the stepper and the
 * main button above the bottom menu; "buy now" and Apple Pay keep their place in the form
 * (`06-kamui/product.scss`).
 */
function StickyProductBar({
  product,
  stickyAddToCart,
  hasPreorder,
}: {
  product: Product;
  stickyAddToCart?: boolean;
  hasPreorder: boolean;
}) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const { store } = useTwilight();
  // The storefront API doesn't send `can_quick_buy` for a product, so gating on it
  // alone never shows the buy-now (+ Apple Pay) widget. Fall back to the store's
  // quick-purchase setting; the button itself still checks status, product type
  // and the wallet's availability before it renders anything.
  const quickBuy = product.can_quick_buy ?? !!store?.settings?.buy_now;
  // The loaded component copies host attributes (not properties) onto its inner salla-button.
  const addButtonRef = useCallback((el: HTMLElement | null) => {
    el?.setAttribute('width', 'wide');
    el?.setAttribute('type', 'submit');
  }, []);
  // Sold out with nothing to sign up for: on phones the pinned bar shows only the
  // out-of-stock label. "Notify me" (`out-and-notify`) keeps its button.
  const soldOut = product.is_out_of_stock && product.status !== 'out-and-notify';
  const oneOnly = product.is_hidden_quantity || product.type === 'booking';
  return (
    <section
      className={[
        'sticky-product-bar',
        stickyAddToCart && 'sticky-product-bar--pinned',
        soldOut && 'sticky-product-bar--sold-out',
        oneOnly && 'sticky-product-bar--one-only',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {stickyAddToCart && <StickyPrice product={product} />}

      {/* Out of stock there is nothing to count; it stays mounted so the number is kept. */}
      <div className="sticky-product-bar__quantity" hidden={product.is_out_of_stock || undefined}>
        {!oneOnly && <span className="form-label">{t('pages.products.quantity')}</span>}
        <StickyQuantityField product={product} />
      </div>

      {hydrated ? (
        <SallaAddProductButton
          ref={addButtonRef}
          {...(quickBuy ? { quickBuy: true } : {})}
          {...(stickyAddToCart ? { supportStickyBar: true } : {})}
          {...(product.is_require_shipping ? { requiredShipping: true } : {})}
          {...(hasPreorder ? { hasPreOrder: true } : {})}
          amount={
            typeof product.base_currency_price === 'object'
              ? product.base_currency_price.amount
              : product.base_currency_price
          }
          className="sticky-product-bar__btn"
          productStatus={product.status}
          productType={product.type}
          productId={product.id}
          type="submit"
          width="wide"
          {...(product.notify_availability
            ? {
                ...(product.notify_availability.subscribed ? { isSubscribed: true } : {}),
                channels: product.notify_availability.channels.join(','),
                ...(product.notify_availability.subscribed_options
                  ? {
                      subscribedOptions: JSON.stringify(
                        product.notify_availability.subscribed_options
                      ),
                    }
                  : {}),
                ...(product.notify_availability.options ? { notifyOptionsAvailability: true } : {}),
              }
            : {})}
        >
          {product.add_to_cart_label}
        </SallaAddProductButton>
      ) : (
        <div className="sticky-product-bar__btn" />
      )}
    </section>
  );
}

/**
 * Theme fork of the engine `AddToCartForm`.
 *
 * Differs from the engine version: the options come with the first available value picked where
 * one is required (`productOptions.ts`) and sit in the collapsible `ProductOptionsPanel` when
 * there are many; the blocks are panels of the product card (`06-kamui/product.scss`); the price
 * is in `ProductDetails`, and only the pinned phone bar repeats it.
 * Upgrade notes: `FORKS.md`.
 */
export function AddToCartForm({
  product,
  stickyAddToCart,
  giftingIntro,
  formStartSlot,
  formEndSlot,
}: AddToCartFormProps) {
  const [activeCollapse, setActiveCollapse] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const options = useMemo(
    () => withFirstChoice((product.options ?? []) as PanelOption[]),
    [product.options]
  );

  // Stop the add-to-cart spinner once the cart request resolves (either way).
  // Unsubscribe through the same `cart` reference `on*` used — `off*` finds the
  // wrapper `on*` registered by identity, so re-reading `window.salla.cart.event`
  // fresh in the cleanup wouldn't reliably remove it. Without this, navigating
  // product to product (this component remounts per product) left every prior
  // product's listeners still firing.
  useEffect(() => {
    const stop = () => addButton(formRef.current)?.stop?.();
    const cart = window.salla?.cart?.event;
    cart?.onItemAdded?.(stop);
    cart?.onItemAddedFailed?.(stop);
    return () => {
      cart?.offItemAdded?.(stop);
      cart?.offItemAddedFailed?.(stop);
    };
  }, []);

  // stable ref: an inline arrow re-runs on every render and resets the user's selection
  const optionsRef = useCallback(
    (el: { setOptionsData?: (data: never[]) => void } | null) =>
      void el?.setOptionsData?.(options as never[]),
    [options]
  );

  // salla-product-options reads its `options` prop only in its constructor (no
  // @Watch), and on first load that constructor runs before sdk.init has set
  // page.id — so its getDetails(page.id) fallback fetches nothing and the options
  // never reflect. Seed page.id (=== product.id) and wait for the SDK to be ready
  // before mounting the element so its fallback resolves on first load too.
  const [optionsReady, setOptionsReady] = useState(false);
  useEffect(() => {
    const salla = window.salla;
    if (!salla) return;
    let alive = true;
    salla.config?.set?.('page.id', product.id);
    Promise.resolve(salla.onReady?.()).finally(() => {
      if (alive) setOptionsReady(true);
    });
    return () => {
      alive = false;
    };
  }, [product.id]);

  const handleCollapseToggle = useCallback((id: string) => {
    setActiveCollapse((current) => (current === id ? null : id));
  }, []);

  const hasPreorder = Boolean(product.has_preorder_campaign && product.preorder);

  return (
    <form
      ref={formRef}
      className="form product-form"
      encType="multipart/form-data"
      method="post"
      onClickCapture={handleQuickBuyClick}
      onSubmit={handleSubmit}
      onChange={handleChange}
    >
      <input type="hidden" name="id" value={product.id} />

      {formStartSlot}

      {optionsReady && options.length > 0 && (
        <ProductOptionsPanel options={options}>
          <SallaProductOptions
            key={product.id}
            // constructor-only options parse: push data via ref on client remount
            ref={optionsRef}
            options={JSON.stringify(options)}
            productId={product.id}
          />
        </ProductOptionsPanel>
      )}

      {product.has_bundle_products && (
        <SallaMultipleBundleProduct bundleSections={JSON.stringify(product)} />
      )}

      <WeightAndSizeGuideSection product={product} />

      <AttachmentsSection
        product={product}
        activeCollapse={activeCollapse}
        onToggle={handleCollapseToggle}
      />

      {formEndSlot}

      {hasPreorder ? (
        <section className="product-preorder">
          <SallaCountDown preOrder={JSON.stringify(product.preorder)} boxed labeled />
        </section>
      ) : null}

      <StickyProductBar
        product={product}
        stickyAddToCart={stickyAddToCart}
        hasPreorder={hasPreorder}
      />

      {product.giftable && (
        <SallaGifting
          className="product-gifting"
          widgetSubtitle={giftingIntro}
          productId={product.id}
          {...(product.is_require_shipping ? { physicalProducts: true } : {})}
        />
      )}
    </form>
  );
}
