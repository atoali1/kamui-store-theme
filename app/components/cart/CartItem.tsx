import { useCallback, useEffect, useRef, useState } from 'react';
import type { Money, CartItem as CartItemType } from '@salla.sa/twilight-theme-engine/types';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { Link, Image } from '@salla.sa/twilight-theme-engine/common';
import { useCartItemRemoval } from '@salla.sa/twilight-theme-engine/cart';
import { SallaCartItemOffers } from '@salla.sa/twilight-components-react/cart-item-offers';
import { CloseIcon, MinusIcon, PlusIcon } from '../icons';
import { ProductOptionsPanel, type PanelOption } from '../common/ProductOptionsPanel';
import { trackCartEdit } from './cartEdits';
import { CartItemExtras } from './CartItemExtras';

interface CartItemProps {
  item: CartItemType;
  isFirst?: boolean;
  /** Called after a successful quantity change / delete so the page can refetch. */
  onMutated?: () => void;
}

function toNumber(value: number | Money | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return value.amount;
}

function moneyCurrency(value: number | Money | undefined): string | undefined {
  if (typeof value !== 'object') return undefined;
  return value.currency;
}

/** Salla's own words for a change it refused, such as more than is in stock. */
function refusalReason(error: unknown): string | undefined {
  const answer = (
    error as {
      response?: { data?: { error?: { message?: string; fields?: Record<string, string[]> } } };
    }
  )?.response?.data?.error;
  return Object.values(answer?.fields ?? {}).flat()[0] ?? answer?.message;
}

/**
 * Plain-React quantity stepper — the `<salla-quantity-input>` web component
 * (deferred or Core) either stuck on its skeleton or never wired its buttons
 * here, so the pill (`.s-quantity-input-*`, styled in `quantity-stepper.scss`)
 * is rebuilt in React and the change is pushed straight to `salla.cart`.
 */
function CartQuantity({
  value,
  max,
  label,
  disabled = false,
  onChange,
}: {
  value: number;
  max?: number;
  label: string;
  /** Row is being removed — freeze the stepper and drop any pending commit. */
  disabled?: boolean;
  onChange: (quantity: number) => Promise<void>;
}) {
  const [qty, setQty] = useState(value);
  // What the box shows while it holds no quantity yet (cleared, or a lone 0) —
  // `null` once it does. Nothing is sent for it, and leaving the box restores `qty`.
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Tells checkout (`cartEdits`) that the queued quantity will not be sent any more.
  const settle = useRef<() => void>(undefined);

  const dropQueued = useCallback(() => {
    clearTimeout(timer.current);
    settle.current?.();
    pending.current = false;
  }, []);

  // follow a server-corrected quantity on refetch, but not while the user is
  // mid-edit (a stale refetch would otherwise snap the number back)
  useEffect(() => {
    if (!pending.current) setQty(value);
  }, [value]);

  // Never let a debounced commit fire after the row is gone (deleted mid-edit)
  // or once it's being deleted — it would `updateItem` a stale / removed id.
  useEffect(() => {
    if (disabled) dropQueued();
  }, [disabled, dropQueued]);
  useEffect(() => dropQueued, [dropQueued]);

  const commit = useCallback(
    (next: number) => {
      const clamped = Math.max(1, max ? Math.min(next, max) : next);
      setQty(clamped);
      setDraft(null);
      dropQueued();
      pending.current = true;
      let sent!: () => void;
      trackCartEdit(new Promise<void>((resolve) => (sent = resolve)));
      settle.current = sent;
      timer.current = setTimeout(() => {
        pending.current = false;
        settle.current = undefined;
        // Revert to the server-confirmed `value`, not the locally-optimistic
        // chain — a failed update never changes it, and mid-burst edits (e.g.
        // 3 -> 4 before 2 -> 3 ever committed) would otherwise roll back to
        // an unconfirmed intermediate quantity instead of the real one.
        onChange(clamped)
          .catch(() => setQty(value))
          .finally(sent);
      }, 350);
    },
    [max, onChange, value, dropQueued]
  );

  return (
    <div className="s-quantity-input">
      <div className="s-quantity-input-container">
        <button
          type="button"
          className="s-quantity-input-increase-button s-quantity-input-button"
          aria-label={`${label} +`}
          disabled={disabled || (!!max && qty >= max)}
          onClick={() => commit(qty + 1)}
        >
          <PlusIcon aria-hidden="true" />
        </button>
        <input
          className="s-quantity-input-input"
          name="quantity"
          inputMode="numeric"
          aria-label={label}
          value={draft ?? qty}
          disabled={disabled}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            const n = parseInt(digits, 10);
            // Clearing the box to type a new number must not send 1 first (and turn
            // the next digit into "15"): wait until it holds a quantity.
            if (n >= 1) commit(n);
            else {
              // Drop a send queued by the previous keystroke (12 -> "1" -> "").
              dropQueued();
              setQty(value);
              setDraft(digits);
            }
          }}
          onBlur={() => setDraft(null)}
        />
        <button
          type="button"
          className="s-quantity-input-decrease-button s-quantity-input-button"
          aria-label={`${label} -`}
          disabled={disabled || qty <= 1}
          onClick={() => commit(qty - 1)}
        >
          <MinusIcon aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Name, unit price before and after the discount, weight and offers. */
function CartItemInfo({ item }: { item: CartItemType }) {
  const { t } = useTranslation();
  const { format } = useMoney();
  const money = (value: number | Money | undefined) =>
    format(toNumber(value), { currency: moneyCurrency(value) });

  return (
    <div className="cart-item__info">
      <h2 className="cart-item__name">
        <Link to={item.url}>{item.product_name}</Link>
      </h2>

      <div className="cart-item__prices">
        {item.offer && <s className="item-regular-price">{money(item.product_price)}</s>}
        {item.is_on_sale && <s className="item-original-price">{money(item.original_price)}</s>}
        <span className={`item-price${item.has_discount ? ' is-discounted' : ''}`}>
          {money(item.price)}
        </span>
      </div>

      {item.weight_label && (
        <p className="cart-item__meta">
          {t('pages.products.weight')}: <span>{item.weight_label}</span>
        </p>
      )}

      {item.offer && !item.detailed_offers?.length && (
        <p className="cart-item__meta old-offers">
          <i className="sicon-discount-calculator offer-icon" aria-hidden="true" />
          <span className="offer-name">{item.offer.names}</span>
        </p>
      )}

      {item.detailed_offers && item.detailed_offers.length > 0 && (
        <SallaCartItemOffers
          quantity={item.quantity}
          itemId={String(item.id) as never}
          productPrice={toNumber(item.product_price) ?? 0}
          offers={JSON.stringify(item.detailed_offers)}
        />
      )}
    </div>
  );
}

/** Donating rows have no control; hidden-quantity rows show a static number;
 * everything else gets the stepper. */
function CartItemQuantity({
  item,
  disabled,
  onChange,
}: {
  item: CartItemType;
  disabled: boolean;
  onChange: (quantity: number) => Promise<void>;
}) {
  const { t } = useTranslation();

  if (item.type === 'donating') return <span></span>;

  if (item.is_hidden_quantity) {
    return (
      <>
        <input
          type="hidden"
          value={item.quantity}
          name="quantity"
          aria-label={t('pages.products.quantity', 'Quantity')}
        />
        <span className="cart-item__fixed-quantity">{item.quantity}</span>
      </>
    );
  }

  return (
    <CartQuantity
      value={item.quantity}
      max={item.max_quantity ?? undefined}
      label={t('pages.products.quantity', 'Quantity')}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

/** Out of stock beats any price; offers use their own special total. */
function cartItemTotalLabel(
  item: CartItemType,
  format: ReturnType<typeof useMoney>['format'],
  t: ReturnType<typeof useTranslation>['t']
) {
  if (!item.is_available) return t('pages.products.out_of_stock', 'Out of Stock');
  return item.detailed_offers?.length
    ? format(toNumber(item.total_special_price), {
        currency: moneyCurrency(item.total_special_price),
      })
    : format(toNumber(item.total), { currency: moneyCurrency(item.total) });
}

/**
 * One cart item as a card: picture, name and price, quantity, total, remove, the picked options,
 * and the note and files when the product accepts them. Theme fork of the engine `CartItem`,
 * upgrade notes: `FORKS.md`.
 */
export function CartItem({ item, isFirst = false, onMutated }: CartItemProps) {
  const { t } = useTranslation();
  const { format } = useMoney();
  const [deleting, setDeleting] = useState(false);
  // Set once the item is deleted with no `onMutated` to refetch the cart.
  const [removed, setRemoved] = useState(false);
  // Belt-and-suspenders against `CartQuantity`'s debounced commit: it cancels
  // its pending timer once `disabled` propagates, but that's a render away —
  // a delete within the 350ms debounce window could otherwise still fire a
  // stale `updateItem` for an id that's already gone. Set synchronously in
  // `handleDelete`, before the delete request even starts.
  const deletingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const changeQuantity = useCallback(
    async (quantity: number) => {
      if (deletingRef.current) return;
      const form = formRef.current;
      // Like Twig, post the whole item form: the API rejects a quantity without the item's options.
      if (form && !form.reportValidity()) throw new Error('Required options are missing');
      const payload = form ? new FormData(form) : undefined;
      payload?.set('quantity', String(quantity));
      // Refetch only on success — on rejection the caller reverts the
      // optimistic quantity locally instead (server state didn't change).
      try {
        await window.salla?.cart.updateItem(payload ?? { id: item.id, quantity });
      } catch (error) {
        // The SDK stays silent here, and the number would jump back for no visible reason.
        const reason = refusalReason(error);
        if (reason) window.salla?.notify.error(reason);
        throw error;
      }
      onMutated?.();
    },
    [item.id, onMutated]
  );

  const saveNote = async () => {
    const form = formRef.current;
    // Not `reportValidity()`: it would move the shopper away from what they press next.
    if (!form?.checkValidity()) throw new Error('Required options are missing');
    await window.salla?.cart.updateItem(new FormData(form));
    onMutated?.();
  };

  // Only the item's product-options run through the SDK form handler; the
  // quantity stepper and the note post to `salla.cart` themselves (above).
  const handleChange = (e: React.ChangeEvent<HTMLFormElement>) => {
    if (!(e.target as HTMLElement)?.closest?.('salla-product-options')) return;
    window.salla?.form.onChange('cart.updateItem', e);
    window.setTimeout(() => onMutated?.(), 800);
  };

  const handleDelete = async () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    try {
      await window.salla?.cart.deleteItem(item.id);
      // Prefer a refetch (also refreshes the summary); fall back to dropping the row.
      if (onMutated) onMutated();
      else setRemoved(true);
    } catch (error) {
      deletingRef.current = false;
      setDeleting(false);
      throw error;
    }
  };

  // Guests delete straight away; logged-in shoppers are first offered to move it to the wishlist.
  const { requestRemove, prompt } = useCartItemRemoval(item, { onDelete: handleDelete });

  if (removed) return null;

  const isFreeProduct = toNumber(item.price) === 0 && item.has_discount;

  return (
    <form ref={formRef} onChange={handleChange} id={`item-${item.id}`}>
      <section className={`cart-item${deleting ? ' is-removing' : ''}`}>
        <input type="hidden" name="id" value={item.id} />

        <div className="cart-item__row">
          <Link to={item.url} className="cart-item__picture">
            <Image
              src={item.product_image}
              alt={item.product_name}
              width={132}
              height={74}
              objectFit="contain"
              priority={isFirst}
              noWrapper
            />
            {isFreeProduct && (
              <span className="cart-item__free">
                {t('pages.loyalty_program.free_product', 'Free')}
              </span>
            )}
          </Link>

          <CartItemInfo item={item} />

          <div className="cart-item__controls">
            <CartItemQuantity item={item} disabled={deleting} onChange={changeQuantity} />
            <p className="cart-item__total">
              {t('blocks.cart.item_total', 'Total')}:{' '}
              <span className="item-total">{cartItemTotalLabel(item, format, t)}</span>
            </p>
          </div>

          <button
            type="button"
            className="cart-item__delete"
            aria-label={`${t('common.elements.remove', 'Remove from the cart')}: ${item.product_name}`}
            aria-busy={deleting}
            disabled={deleting}
            onClick={requestRemove}
          >
            {deleting ? (
              <span className="cart-item__delete-spinner" aria-hidden="true" />
            ) : (
              <CloseIcon aria-hidden="true" />
            )}
          </button>
        </div>

        {item.options && item.options.length > 0 && (
          // The cart API sends the full option objects `<salla-product-options>` renders.
          <ProductOptionsPanel options={item.options as unknown as PanelOption[]}>
            {/* Raw element, not the React wrapper: the wrapper assigns `options` after the
                element's constructor has run, so it falls back to fetching the product's
                default options (nothing selected) instead of showing the cart item's
                selection. As an attribute it is set before connect. The element also
                parses `options` once, so key on the data to remount when it changes. */}
            <salla-product-options
              key={JSON.stringify(item.options)}
              options={JSON.stringify(item.options)}
              product-id={item.product_id}
            />
          </ProductOptionsPanel>
        )}

        <CartItemExtras item={item} onSaveNote={saveNote} />
        {prompt}
      </section>
    </form>
  );
}
