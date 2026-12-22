import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { ProductCard } from '../../../app/components/product/ProductCard';
import { PRODUCT_IMAGE_PLACEHOLDER } from '../../../app/lib/productImage';

const wishlistState = { ids: [] as number[] };

// The engine's card: it draws its own heart in the picture's corner, except on a row card,
// so a `layout` change on a mounted card unmounts that button while the card stays.
vi.mock('@salla.sa/twilight-theme-engine/product', () => ({
  ProductCard: ({
    product,
    layout = 'vertical',
  }: {
    product: { id: number; name: string; image?: { url?: string } };
    layout?: string;
  }) => (
    <div
      className={`s-product-card-entry s-product-card-${layout}`}
      data-testid="engine-card"
      data-image={product.image?.url}
    >
      <div className="s-product-card-image" data-testid="picture">
        <img src={product.image?.url} alt="" />
        {layout !== 'horizontal' && (
          <div className="s-button-wrap">
            <button type="button" className="s-product-card-wishlist-btn" aria-label="engine heart" />
          </div>
        )}
      </div>
      <div className="s-product-card-content-footer" data-testid="footer">
        <salla-add-product-button fill="outline" />
      </div>
    </div>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useWishlist', () => ({
  useWishlist: () => ({
    has: (id: number) => wishlistState.ids.includes(id),
    toggle: vi.fn((id: number) => {
      wishlistState.ids = wishlistState.ids.includes(id)
        ? wishlistState.ids.filter((x) => x !== id)
        : [...wishlistState.ids, id];
    }),
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }),
}));

const product = { id: 42, name: 'Test product' } as never;
const heart = () => document.querySelector<HTMLButtonElement>('.kamui-card-heart button');

beforeEach(() => {
  wishlistState.ids = [];
  cleanup();
});

describe('ProductCard', () => {
  it('shows the placeholder, whole, for a product with no photo', () => {
    const { getByTestId } = render(<ProductCard product={product} />);
    const card = getByTestId('engine-card');
    expect(card.getAttribute('data-image')).toBe(PRODUCT_IMAGE_PLACEHOLDER);
    expect(card.parentElement?.hasAttribute('data-image-placeholder')).toBe(true);
  });

  it('leaves a product with a photo as it is', () => {
    const photo = { id: 1, name: 'Photo', image: { url: 'https://example.com/a.jpg' } } as never;
    const { getByTestId } = render(<ProductCard product={photo} />);
    const card = getByTestId('engine-card');
    expect(card.getAttribute('data-image')).toBe('https://example.com/a.jpg');
    expect(card.parentElement?.hasAttribute('data-image-placeholder')).toBe(false);
  });

  it("puts its own heart in the picture's corner and leaves the engine's where it was", async () => {
    const { getByLabelText, getByTestId } = render(<ProductCard product={product} />);
    await waitFor(() => expect(heart()).toBeTruthy());

    expect(heart()?.closest('[data-testid="picture"]')).toBe(getByTestId('picture'));
    expect(getByLabelText('engine heart').closest('[data-testid="picture"]')).toBeTruthy();
    expect(heart()).not.toBe(getByLabelText('engine heart'));
  });

  it('leaves the heart of a row card to the engine', async () => {
    render(<ProductCard product={product} layout="horizontal" />);
    await waitFor(() =>
      expect(document.querySelector('salla-add-product-button')?.getAttribute('fill')).toBe('solid')
    );
    expect(heart()).toBeNull();
  });

  it('toggles the wishlist', async () => {
    render(<ProductCard product={product} />);
    await waitFor(() => expect(heart()).toBeTruthy());
    heart()?.click();
    expect(wishlistState.ids).toContain(42);
  });

  it('shows a saved product as added when the list sends its id as a string', async () => {
    wishlistState.ids = [42];
    render(<ProductCard product={{ id: '42', name: 'Listed' } as never} />);

    await waitFor(() => expect(heart()?.className).toContain('s-product-card-wishlist-added'));
    expect(heart()?.getAttribute('aria-pressed')).toBe('true');
  });

  it('reports an unsaved product as not pressed', async () => {
    render(<ProductCard product={product} />);
    await waitFor(() => expect(heart()?.getAttribute('aria-pressed')).toBe('false'));
  });

  it('marks the heart with the product id, as Twig does, so wishlist apps can find it', async () => {
    render(<ProductCard product={product} />);
    await waitFor(() => expect(heart()?.getAttribute('data-id')).toBe('42'));
  });

  it('unmounts cleanly, and survives a layout change that takes the engine heart away', async () => {
    // Moving the engine's own button (`appendChild`) made React throw `NotFoundError` here.
    const { rerender, unmount } = render(<ProductCard product={product} />);
    await waitFor(() => expect(heart()).toBeTruthy());

    expect(() => rerender(<ProductCard product={product} layout="horizontal" />)).not.toThrow();
    await waitFor(() => expect(heart()).toBeNull());
    expect(() => unmount()).not.toThrow();
  });

  it("frames the picture by the size in Salla's image URL, before it loads", () => {
    const shapeOf = (url: string) => {
      const { container, unmount } = render(
        <ProductCard product={{ id: 1, name: 'Shape', image: { url } } as never} />
      );
      const shape = container.firstElementChild?.getAttribute('data-kamui-shape');
      unmount();
      return shape;
    };
    expect(shapeOf('https://cdn.salla.sa/x/ab-500x230.625-cd.jpg')).toBe('wide');
    expect(shapeOf('https://cdn.salla.sa/x/ab-500x500-cd.png')).toBe('square');
    expect(shapeOf('https://cdn.salla.sa/x/ab-375x500-cd.png')).toBe('square');
    expect(shapeOf('https://example.com/a.jpg')).toBeNull();
  });

  it('reads the shape from the picture itself once it has loaded', () => {
    const photo = { id: 1, name: 'Photo', image: { url: 'https://example.com/a.jpg' } } as never;
    const { container } = render(<ProductCard product={photo} />);
    const img = container.querySelector('img')!;
    Object.defineProperties(img, { naturalWidth: { value: 600 }, naturalHeight: { value: 600 } });
    fireEvent.load(img);
    expect(container.firstElementChild?.getAttribute('data-kamui-shape')).toBe('square');
  });

  it('gives the styles the translated sold-out words, only for a sold-out product', () => {
    const words = (extra: object) => {
      const { container, unmount } = render(
        <ProductCard product={{ id: 1, name: 'Stock', ...extra } as never} />
      );
      const value = (container.firstElementChild as HTMLElement).style.getPropertyValue(
        '--kamui-sold-out'
      );
      unmount();
      return value;
    };
    expect(words({ is_out_of_stock: true })).toBe('"Out of Stock"');
    expect(words({ is_out_of_stock: false })).toBe('');
  });
});
