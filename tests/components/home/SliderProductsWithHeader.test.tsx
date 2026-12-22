import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  SliderProductsWithHeader,
  type SliderProductsWithHeaderData,
} from '../../../app/components/home/SliderProductsWithHeader';

const listMock = vi.fn();

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k }),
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
  Image: ({ src }: { src?: string }) => <img src={src} alt="" />,
}));

vi.mock('../../../app/components/product', () => ({
  ProductCard: ({ product }: { product: { name?: string } }) => (
    <div data-testid="product-card">{product.name}</div>
  ),
}));

function renderBlock(data: SliderProductsWithHeaderData) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <SliderProductsWithHeader data={data} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  listMock.mockReset();
  listMock.mockResolvedValue({ items: [{ id: 1, name: 'P1' }, { id: 2, name: 'P2' }] });
});

describe('SliderProductsWithHeader', () => {
  it('shows the products of its source over the picture, under its title and text', async () => {
    const { container, findAllByTestId, getByText } = renderBlock({
      background: 'bg.jpg',
      title: 'Gems',
      description: 'All of them',
      display_all_url: '/gems',
      products: { source: 'categories', source_value: [5] },
    });
    expect(await findAllByTestId('product-card')).toHaveLength(2);
    expect(listMock).toHaveBeenCalledWith({ source: 'categories', sourceValue: [5] });
    expect(container.querySelector('.kamui-stage__backdrop img')?.getAttribute('src')).toBe('bg.jpg');
    expect(container.querySelector('h2')?.textContent).toBe('Gems');
    expect(getByText('All of them')).toBeTruthy();
    expect(getByText('View All').getAttribute('href')).toBe('/gems');
  });

  it('asks by id for the products it was saved with', async () => {
    const { findAllByTestId } = renderBlock({ products: [{ id: 7 }, { id: 9 }] as never });
    await findAllByTestId('product-card');
    expect(listMock).toHaveBeenCalledWith({ source: 'selected', sourceValue: [7, 9] });
  });

  it.each([
    ['a title', { title: 'Gems' }],
    ['a description', { description: 'All of them' }],
    ['a background', { background: 'bg.jpg' }],
  ])('keeps the header with only %s and no products', (_label, data) => {
    const { container } = renderBlock({ products: [], ...data });
    expect(container.querySelector('.kamui-product-stage')).toBeTruthy();
    expect(container.querySelector('.scroll-carousel')).toBeNull();
    expect(listMock).not.toHaveBeenCalled();
  });

  it('hides when its source is empty and the header has nothing to show', async () => {
    listMock.mockResolvedValue({ items: [] });
    const { container } = renderBlock({ products: { source: 'offers' } });
    await waitFor(() => expect(container.firstChild).toBeNull());
  });
});
