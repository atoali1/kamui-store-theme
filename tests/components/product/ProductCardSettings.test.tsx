import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { ProductCard } from '../../../app/components/product/ProductCard';

// The merchant's Theme Editor settings each test sees; `beforeEach` empties them.
const settings = vi.hoisted<Record<string, unknown>>(() => ({}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme: { settings } }),
}));

// The engine card: the props it got land on attributes; the footer only exists
// with an add button, as upstream.
vi.mock('@salla.sa/twilight-theme-engine/product', () => ({
  ProductCard: ({
    product,
    layout = 'vertical',
    withoutAddButton,
  }: {
    product: { id: number; is_on_sale?: boolean };
    layout?: string;
    withoutAddButton?: boolean;
  }) => (
    <div
      className={`s-product-card s-product-card-entry s-product-card-${layout}`}
      data-testid="engine-card"
      data-without-add={withoutAddButton ? 'true' : 'false'}
    >
      <div className="s-product-card-image" />
      <div className="s-product-card-content" data-testid="content">
        {product.is_on_sale && (
          <div className="s-product-card-sale-price" data-testid="sale">
            <h4>75</h4>
            <span>100</span>
          </div>
        )}
        {!withoutAddButton && (
          <div className="s-product-card-content-footer" data-testid="footer">
            <salla-add-product-button />
          </div>
        )}
      </div>
    </div>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useWishlist', () => ({
  useWishlist: () => ({ has: () => false, toggle: vi.fn() }),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }),
}));

const product = {
  id: 7,
  name: 'Account',
  image: { url: 'https://cdn.test/a.webp' },
  is_on_sale: true,
  sale_price: 75,
  regular_price: 100,
} as never;

const wrapper = (container: HTMLElement) => container.firstElementChild as HTMLElement;

beforeEach(() => {
  for (const key of Object.keys(settings)) delete settings[key];
  cleanup();
});

describe('ProductCard Theme Editor settings', () => {
  it('adds no attributes and no chip for an unconfigured store', async () => {
    const { container, getByTestId } = render(<ProductCard product={product} />);
    await waitFor(() => expect(container.querySelector('.kamui-card-heart')).toBeTruthy());

    const attrs = [...wrapper(container).attributes].map((a) => a.name);
    expect(attrs.filter((n) => n.startsWith('data-kamui'))).toEqual([]);
    expect(container.querySelector('.kamui-card-discount')).toBeNull();
    expect(getByTestId('engine-card').getAttribute('data-without-add')).toBe('false');
  });

  it('puts the look settings on the wrapper for the CSS', () => {
    Object.assign(settings, {
      kamui_card_style: 'outlined',
      kamui_card_radius: 'none',
      kamui_card_image_fit: 'cover',
      kamui_price_color: '#0f766e',
      kamui_discount_style: 'outline',
    });
    const { container } = render(<ProductCard product={product} />);
    const root = wrapper(container);

    expect(root.getAttribute('data-kamui-card-style')).toBe('outlined');
    expect(root.getAttribute('data-kamui-card-radius')).toBe('none');
    expect(root.getAttribute('data-kamui-card-fit')).toBe('cover');
    expect(root.getAttribute('data-kamui-discount')).toBe('outline');
    expect(root.getAttribute('data-kamui-price')).toBe('custom');
    expect(root.style.getPropertyValue('--kamui-price-color')).toBe('#0f766e');
    // still a layout-less wrapper
    expect(root.style.display).toBe('contents');
  });

  it('drops the heart when the wishlist is switched off', async () => {
    settings.kamui_card_show_wishlist = false;
    const { container, getByTestId } = render(<ProductCard product={product} />);

    await waitFor(() => expect(getByTestId('footer')).toBeTruthy());
    expect(container.querySelector('.kamui-card-heart')).toBeNull();
    expect(wrapper(container).getAttribute('data-kamui-card-wishlist')).toBe('off');
  });

  it('renders the card without its add button, and a row card keeps a heart', async () => {
    settings.kamui_card_show_add_button = false;
    const { container, getByTestId } = render(<ProductCard product={product} layout="horizontal" />);

    // The engine puts a row card's heart in the footer, which goes with the button.
    expect(getByTestId('engine-card').getAttribute('data-without-add')).toBe('true');
    await waitFor(() =>
      expect(getByTestId('content').querySelector('.kamui-card-heart button')).toBeTruthy()
    );
    expect(container.querySelector('salla-add-product-button')).toBeNull();
  });

  it("adds a discount chip worked out from Salla's prices", async () => {
    settings.kamui_show_discount_percent = true;
    const { getByTestId } = render(<ProductCard product={product} />);

    await waitFor(() =>
      expect(getByTestId('sale').querySelector('.kamui-card-discount')?.textContent).toBe('-25%')
    );
  });

  it('marks a pre-order card so the discount badge settings leave its label alone', () => {
    settings.kamui_discount_style = 'hidden';
    const preorder = { ...(product as object), preorder: { label: 'طلب مسبق' } } as never;
    const { container } = render(<ProductCard product={preorder} />);

    expect(wrapper(container).getAttribute('data-kamui-preorder')).toBe('true');
  });
});
