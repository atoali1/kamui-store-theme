import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { CartItem as CartItemType } from '@salla.sa/twilight-theme-engine/types';
import { cartEditsSettled } from '../../../app/components/cart/cartEdits';
import { CartItem } from '../../../app/components/cart/CartItem';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useMoney', () => ({
  useMoney: () => ({ format: (amount: unknown) => String(amount) }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children?: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
  Image: ({ alt }: { alt?: string }) => <img alt={alt} />,
}));

// A guest's removal: no wishlist question first.
vi.mock('@salla.sa/twilight-theme-engine/cart', () => ({
  useCartItemRemoval: (_item: unknown, { onDelete }: { onDelete: () => Promise<void> }) => ({
    requestRemove: () => void onDelete().catch(() => {}),
    prompt: null,
  }),
}));

const item = {
  id: 1,
  product_id: 2,
  product_name: 'Product',
  product_image: '',
  url: '/p2',
  quantity: 1,
  price: 10,
  product_price: 10,
  total: 10,
  is_available: true,
  weight_label: '2 kg',
} as unknown as CartItemType;

describe('CartItem weight', () => {
  it("labels the weight with Twig's pages.products.weight key", () => {
    render(<CartItem item={item} />);
    expect(screen.getByText(/pages\.products\.weight/)).toBeTruthy();
    expect(screen.getByText('2 kg')).toBeTruthy();
  });
});

describe('CartItem quantity', () => {
  const updateItem = vi.fn(() => Promise.resolve());
  let originalSalla: unknown;

  beforeEach(() => {
    vi.useFakeTimers();
    originalSalla = (window as { salla?: unknown }).salla;
    (window as { salla?: unknown }).salla = { cart: { updateItem } };
  });

  afterEach(() => {
    vi.useRealTimers();
    (window as { salla?: unknown }).salla = originalSalla;
    updateItem.mockClear();
  });

  function renderWithOption(value: string) {
    const { container } = render(<CartItem item={item} />);
    const form = container.querySelector('form')!;
    const option = document.createElement('input');
    option.name = 'options[7]';
    option.required = true;
    option.value = value;
    form.appendChild(option);
    fireEvent.click(screen.getByLabelText('pages.products.quantity +'));
    act(() => void vi.advanceTimersByTime(400));
  }

  it("posts the whole item form, so the item's options go with the new quantity", () => {
    renderWithOption('Red');
    expect(updateItem).toHaveBeenCalledOnce();
    const payload = (updateItem.mock.calls[0] as unknown[])[0] as FormData;
    expect(payload.get('id')).toBe('1');
    expect(payload.get('quantity')).toBe('2');
    expect(payload.get('options[7]')).toBe('Red');
  });

  it('keeps the quantity in the item form, so an option change does not reset it to 1', () => {
    const { container } = render(<CartItem item={{ ...item, quantity: 3 }} />);
    expect(new FormData(container.querySelector('form')!).get('quantity')).toBe('3');
  });

  it('keeps the quantity and sends nothing while a required option is empty', async () => {
    renderWithOption('');
    await act(async () => {});
    expect(updateItem).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLInputElement>('pages.products.quantity').value).toBe('1');
  });

  it("goes back and shows Salla's reason when the quantity is refused", async () => {
    const error = vi.fn();
    (window as { salla?: unknown }).salla = { cart: { updateItem }, notify: { error } };
    updateItem.mockRejectedValueOnce({
      response: { data: { error: { message: 'Invalid', fields: { quantity: ['Only 1 left'] } } } },
    });
    renderWithOption('Red');
    await act(async () => {});
    expect(error).toHaveBeenCalledWith('Only 1 left');
    expect(screen.getByLabelText<HTMLInputElement>('pages.products.quantity').value).toBe('1');
  });

  const sentQuantities = () =>
    updateItem.mock.calls.map((call) => ((call as unknown[])[0] as FormData).get('quantity'));

  it('waits for a number when the box is cleared, instead of sending 1 and turning 5 into 15', async () => {
    render(<CartItem item={{ ...item, quantity: 3 }} />);
    const box = screen.getByLabelText<HTMLInputElement>('pages.products.quantity');

    fireEvent.change(box, { target: { value: '' } });
    act(() => void vi.advanceTimersByTime(400));
    expect(box.value).toBe('');
    expect(updateItem).not.toHaveBeenCalled();

    fireEvent.change(box, { target: { value: '5' } });
    await act(async () => void vi.advanceTimersByTime(400));
    expect(box.value).toBe('5');
    expect(sentQuantities()).toEqual(['5']);
  });

  it('treats a lone 0 like an empty box', async () => {
    render(<CartItem item={{ ...item, quantity: 3 }} />);
    const box = screen.getByLabelText<HTMLInputElement>('pages.products.quantity');

    fireEvent.change(box, { target: { value: '0' } });
    act(() => void vi.advanceTimersByTime(400));
    expect(box.value).toBe('0');
    expect(updateItem).not.toHaveBeenCalled();

    fireEvent.change(box, { target: { value: '04' } });
    await act(async () => void vi.advanceTimersByTime(400));
    expect(box.value).toBe('4');
    expect(sentQuantities()).toEqual(['4']);
  });

  it('puts the quantity back when the box is left empty', () => {
    render(<CartItem item={{ ...item, quantity: 3 }} />);
    const box = screen.getByLabelText<HTMLInputElement>('pages.products.quantity');

    fireEvent.change(box, { target: { value: '' } });
    fireEvent.blur(box);
    act(() => void vi.advanceTimersByTime(400));

    expect(box.value).toBe('3');
    expect(updateItem).not.toHaveBeenCalled();
  });

  it('shows the quantity again when + is pressed on a cleared box', async () => {
    render(<CartItem item={{ ...item, quantity: 3 }} />);
    const box = screen.getByLabelText<HTMLInputElement>('pages.products.quantity');

    fireEvent.change(box, { target: { value: '' } });
    fireEvent.click(screen.getByLabelText('pages.products.quantity +'));
    await act(async () => void vi.advanceTimersByTime(400));

    expect(box.value).toBe('4');
    expect(sentQuantities()).toEqual(['4']);
  });

  it('sends nothing when 12 is cleared one digit at a time, and puts 12 back on blur', async () => {
    render(<CartItem item={{ ...item, quantity: 12 }} />);
    const box = screen.getByLabelText<HTMLInputElement>('pages.products.quantity');

    fireEvent.change(box, { target: { value: '1' } });
    fireEvent.change(box, { target: { value: '' } });
    await act(async () => void vi.advanceTimersByTime(400));
    expect(updateItem).not.toHaveBeenCalled();

    fireEvent.blur(box);
    expect(box.value).toBe('12');
  });
});

describe('CartItem note', () => {
  const updateItem = vi.fn((_form: FormData) => Promise.resolve());
  const withNote = { ...item, can_add_note: true, notes: null } as unknown as CartItemType;
  let originalSalla: unknown;

  beforeEach(() => {
    originalSalla = (window as { salla?: unknown }).salla;
    (window as { salla?: unknown }).salla = { cart: { updateItem } };
  });

  afterEach(() => {
    (window as { salla?: unknown }).salla = originalSalla;
    updateItem.mockReset();
    updateItem.mockImplementation(() => Promise.resolve());
  });

  async function write(note: string) {
    const box = screen.getByLabelText('pages.products.notes_placeholder');
    fireEvent.change(box, { target: { value: note } });
    await act(async () => void fireEvent.blur(box));
  }

  it('is offered only for products that accept one', () => {
    render(<CartItem item={item} />);
    expect(screen.queryByText('pages.products.add_note')).toBeNull();
  });

  it('opens on its button, with the focus in the box', () => {
    render(<CartItem item={withNote} />);
    const button = screen.getByText('pages.products.add_note');
    const box = screen.getByLabelText('pages.products.notes_placeholder');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(box.closest('[hidden]')).toBeTruthy();

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(box.closest('[hidden]')).toBeNull();
    expect(document.activeElement).toBe(box);
  });

  it('is saved with the item form on leaving the box, once per change', async () => {
    render(<CartItem item={withNote} />);
    fireEvent.click(screen.getByText('pages.products.add_note'));
    await write('Call me first');
    await write('Call me first');

    expect(updateItem).toHaveBeenCalledOnce();
    const form = updateItem.mock.calls[0][0];
    expect(form.get('id')).toBe('1');
    expect(form.get('quantity')).toBe('1');
    expect(form.get('notes')).toBe('Call me first');
    expect(screen.getByRole('status').textContent).toBe('kamui.cart.note_saved');
  });

  it('says so when it could not be saved, and tries again on the next leave', async () => {
    updateItem.mockImplementationOnce(() => Promise.reject(new Error('no connection')));
    render(<CartItem item={withNote} />);
    fireEvent.click(screen.getByText('pages.products.add_note'));
    await write('Call me first');
    expect(screen.getByRole('status').textContent).toBe('kamui.cart.note_failed');

    await write('Call me first');
    expect(updateItem).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('status').textContent).toBe('kamui.cart.note_saved');
  });
});

describe('cartEditsSettled', () => {
  it('waits for a quantity that was changed a moment ago', async () => {
    vi.useFakeTimers();
    const originalSalla = (window as { salla?: unknown }).salla;
    let saved!: () => void;
    const updateItem = vi.fn(() => new Promise<void>((resolve) => (saved = resolve)));
    (window as { salla?: unknown }).salla = { cart: { updateItem } };
    render(<CartItem item={item} />);

    fireEvent.click(screen.getByLabelText('pages.products.quantity +'));
    const settled = vi.fn();
    void cartEditsSettled().then(settled);

    await act(async () => void vi.advanceTimersByTime(400));
    expect(updateItem).toHaveBeenCalledOnce();
    expect(settled).not.toHaveBeenCalled();

    await act(async () => saved());
    expect(settled).toHaveBeenCalled();
    vi.useRealTimers();
    (window as { salla?: unknown }).salla = originalSalla;
  });
});

describe('CartItem delete', () => {
  const deleteItem = vi.fn(() => Promise.resolve());
  let originalSalla: unknown;

  beforeEach(() => {
    originalSalla = (window as { salla?: unknown }).salla;
    (window as { salla?: unknown }).salla = { cart: { deleteItem } };
  });

  afterEach(() => {
    (window as { salla?: unknown }).salla = originalSalla;
    deleteItem.mockClear();
  });

  it('refetches through onMutated after a delete, keeping the row for the refetch to drop', async () => {
    const onMutated = vi.fn();
    const { container } = render(<CartItem item={item} onMutated={onMutated} />);
    await act(async () => {
      fireEvent.click(screen.getByLabelText('common.elements.remove: Product'));
    });
    expect(deleteItem).toHaveBeenCalledWith(1);
    expect(onMutated).toHaveBeenCalledOnce();
    expect(container.querySelector('#item-1')).toBeTruthy();
  });

  it('drops its own row after a delete when nothing refetches the cart', async () => {
    const { container } = render(<CartItem item={item} />);
    await act(async () => {
      fireEvent.click(screen.getByLabelText('common.elements.remove: Product'));
    });
    expect(deleteItem).toHaveBeenCalledWith(1);
    expect(container.querySelector('#item-1')).toBeNull();
  });
});
