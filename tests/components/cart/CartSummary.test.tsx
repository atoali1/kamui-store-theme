import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Cart } from '@salla.sa/twilight-theme-engine/types';
import { trackCartEdit } from '../../../app/components/cart/cartEdits';
import { CartSummary } from '../../../app/components/cart/CartSummary';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks', () => ({ HookSlot: () => null }));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useMoney', () => ({
  useMoney: () => ({ format: (amount: unknown) => `${amount} SAR` }),
}));
vi.mock('@salla.sa/twilight-components-react/button', () => ({
  SallaButton: ({ children, loading, onClick }: Record<string, unknown>) => (
    <button aria-busy={!!loading} onClick={onClick as () => void}>
      {children as React.ReactNode}
    </button>
  ),
}));
vi.mock('@salla.sa/twilight-components-react/cart-coupons', () => ({
  SallaCartCoupons: () => <div data-testid="coupons" />,
}));
vi.mock('@salla.sa/twilight-components-react/gifting', () => ({ SallaGifting: () => null }));
vi.mock('@salla.sa/twilight-components-react/loyalty', () => ({ SallaLoyalty: () => null }));
vi.mock('@salla.sa/twilight-components-react/payments', () => ({ SallaPayments: () => null }));
vi.mock('@salla.sa/twilight-components-react/tiered-offer', () => ({
  SallaTieredOffer: () => null,
}));

const cart = {
  id: 5,
  items: [{ id: 1 }],
  options: [],
  count: 3,
  sub_total: 235,
  total: 235,
  real_shipping_cost: 0,
} as unknown as Cart;

describe('CartSummary', () => {
  const submit = vi.fn(() => Promise.resolve());
  const notifyError = vi.fn();
  let listeners: Map<string, () => void>;
  let originalSalla: unknown;

  beforeEach(() => {
    listeners = new Map();
    originalSalla = (window as { salla?: unknown }).salla;
    (window as { salla?: unknown }).salla = {
      cart: { submit },
      notify: { error: notifyError },
      lang: { get: (key: string) => key },
      event: {
        on: (name: string, callback: () => void) => listeners.set(name, callback),
        off: (name: string) => listeners.delete(name),
      },
    };
  });

  afterEach(() => {
    (window as { salla?: unknown }).salla = originalSalla;
    submit.mockClear();
  });

  const button = () => screen.getByText('pages.cart.complete_order');
  const press = () => act(async () => void fireEvent.click(button()));
  const text = (selector: string) => document.querySelector(selector)?.textContent;

  it('lists only the amounts the cart has', () => {
    const { rerender } = render(<CartSummary cart={cart} />);
    expect(document.querySelectorAll('.cart-summary__row')).toHaveLength(1);
    expect(text('[data-cart-total]')).toBe('235 SAR');

    const more = { ...cart, total: 200, total_discount: 50, tax_amount: 15, real_shipping_cost: 20 };
    rerender(<CartSummary cart={more as unknown as Cart} />);
    expect(text('#tax-amount')).toBe('15 SAR');
    expect(text('#shipping-cost')).toBe('20 SAR');
    expect(text('#total-discount')).toBe('− 50 SAR');
    expect(text('.cart-summary__amount s')).toBe('250 SAR');
  });

  it("offers coupons only when the store's setting allows them", () => {
    const { rerender } = render(<CartSummary cart={cart} />);
    expect(screen.queryByTestId('coupons')).toBeNull();
    rerender(<CartSummary cart={cart} couponsEnabled />);
    expect(screen.getByTestId('coupons')).toBeTruthy();
  });

  it('goes to checkout once, after the last cart change was saved', async () => {
    let saved!: () => void;
    trackCartEdit(new Promise<void>((resolve) => (saved = resolve)));
    render(<CartSummary cart={cart} />);
    await press();
    await press();
    expect(submit).not.toHaveBeenCalled();

    await act(async () => saved());
    expect(submit).toHaveBeenCalledOnce();
    expect(button().getAttribute('aria-busy')).toBe('true');

    // Salla refused it, or asked a guest to log in: the shopper is still here.
    act(() => listeners.get('cart::submit.failed')!());
    expect(button().getAttribute('aria-busy')).toBe('false');
  });

  it('stays on the page when an item misses a required option', async () => {
    const form = document.createElement('form');
    form.id = 'item-1';
    form.innerHTML = '<input required />';
    document.body.append(form);
    render(<CartSummary cart={cart} />);
    await press();
    expect(submit).not.toHaveBeenCalled();
    expect(notifyError).toHaveBeenCalledWith('common.messages.required_fields');
    form.remove();
  });
});
