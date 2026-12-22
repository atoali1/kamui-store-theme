import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FlashDiscount } from '../../../app/components/home/FlashDiscount';
import { ksaDateText, offerEnd } from '../../../app/lib/offerEnd';

const listMock = vi.fn();
const NOW = Date.parse('2026-06-01T12:00:00+03:00');

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, locale: 'ar' }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: {
    queries: {
      list: (params: Record<string, unknown>) => ({
        queryKey: ['products', 'list', params],
        queryFn: () => listMock(params),
      }),
    },
  },
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children?: React.ReactNode }) => <a href={to}>{children}</a>,
}));

vi.mock('@salla.sa/twilight-components-react/count-down', () => ({
  SallaCountDown: ({ date }: { date: string }) => <div data-testid="countdown">{date}</div>,
}));

vi.mock('../../../app/components/product', () => ({
  ProductCard: ({ product }: { product: { name?: string } }) => (
    <div data-testid="product-card">{product.name}</div>
  ),
}));

function renderBlock(data: Record<string, unknown> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <FlashDiscount data={data} />
    </QueryClientProvider>
  );
}

const names = (cards: HTMLElement[]) => cards.map((card) => card.textContent);

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  listMock.mockReset();
});
afterEach(() => vi.useRealTimers());

describe('offerEnd', () => {
  it.each([
    ['2026-06-02', '2026-06-02T23:59:59+03:00'],
    ['2026-06-02 18:30:00', '2026-06-02T18:30:00+03:00'],
    ['2026-06-02T18:30:00Z', '2026-06-02T18:30:00Z'],
    [1780412400, '2026-06-02T15:00:00Z'],
    ['1780412400000', '2026-06-02T15:00:00Z'],
    [{ date: '2026-06-02 18:30:00.000000' }, '2026-06-02T18:30:00+03:00'],
  ])('reads %j', (value, expected) => {
    expect(offerEnd(value)).toBe(Date.parse(expected));
  });

  it.each([null, undefined, '', 0, 'soon'])('has no end for %j', (value) => {
    expect(offerEnd(value)).toBeNull();
  });

  it('writes a moment in Saudi time for the countdown', () => {
    expect(ksaDateText(Date.parse('2026-06-02T15:30:00Z'))).toBe('2026-06-02 18:30:00');
  });
});

describe('FlashDiscount', () => {
  it('shows only offers that are still running, the first to end first, and counts down to it', async () => {
    listMock.mockResolvedValue({
      items: [
        { id: 1, name: 'later', discount_ends: '2026-06-05' },
        { id: 2, name: 'no end', discount_ends: null },
        { id: 3, name: 'over', discount_ends: '2026-05-30' },
        { id: 4, name: 'sold out', discount_ends: '2026-06-02', is_out_of_stock: true },
        { id: 5, name: 'first', discount_ends: '2026-06-01 18:00:00' },
      ],
    });
    const { findAllByTestId, getByTestId } = renderBlock();
    expect(names(await findAllByTestId('product-card'))).toEqual(['first', 'later']);
    expect(getByTestId('countdown').textContent).toBe('2026-06-01 18:00:00');
  });

  it('moves on to the next offer when the first one ends', async () => {
    listMock.mockResolvedValue({
      items: [
        { id: 1, name: 'first', discount_ends: '2026-06-01 12:00:30' },
        { id: 2, name: 'next', discount_ends: '2026-06-03 10:00:00' },
      ],
    });
    const { findAllByTestId, getAllByTestId, getByTestId } = renderBlock();
    expect(await findAllByTestId('product-card')).toHaveLength(2);
    await act(() => vi.advanceTimersByTimeAsync(32_000));
    expect(names(getAllByTestId('product-card'))).toEqual(['next']);
    expect(getByTestId('countdown').textContent).toBe('2026-06-03 10:00:00');
  });

  it('shows the current offers without a countdown when none has an end date', async () => {
    listMock.mockResolvedValue({ items: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }] });
    const { findAllByTestId, queryByTestId, container } = renderBlock();
    expect(await findAllByTestId('product-card')).toHaveLength(2);
    expect(queryByTestId('countdown')).toBeNull();
    expect(container.querySelector('h2')?.textContent).toBe('Offers');
  });

  it('asks for the picked products only', async () => {
    listMock.mockResolvedValue({ items: [{ id: 7, name: 'A' }] });
    const { findAllByTestId } = renderBlock({ products: [7] });
    await findAllByTestId('product-card');
    expect(listMock).toHaveBeenCalledWith({ source: 'selected', sourceValue: [7], perPage: 1 });
  });

  it('hides without offers', async () => {
    listMock.mockResolvedValue({ items: [] });
    const { container } = renderBlock();
    await waitFor(() => expect(container.firstChild).toBeNull());
  });
});
