import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { KamuiNavDrawer } from '../../../app/components/layout/KamuiNavDrawer';

const query: { data: unknown[] | undefined; isSuccess: boolean; enabled?: boolean } = {
  data: [],
  isSuccess: true,
};
const state = { settings: {} as Record<string, unknown> };

vi.mock('@tanstack/react-query', () => ({
  useQuery: (opts: { enabled?: boolean }) => {
    query.enabled = opts.enabled;
    return opts.enabled === false ? { data: undefined, isSuccess: false } : query;
  },
}));

vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return { ...actual, createPortal: (node: React.ReactNode) => node };
});

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({
    t: (_k: string, fb?: string) => fb ?? _k,
    languageName: 'العربية',
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({
    store: { name: 'Store', url: '/', logo: '/store-logo.png', settings: {} },
    currency: { code: 'SAR' },
    theme: { settings: state.settings },
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/menu', () => ({
  menu: { queries: { header: () => ({ queryKey: ['menus', 'header'] }) } },
}));

const menuItems = [
  { id: 1, title: 'العروض', url: '/offers', image: 'https://cdn.salla.sa/offers.png' },
  {
    id: 2,
    title: 'الحسابات',
    url: '/accounts',
    children: [
      { id: 21, title: 'أندرويد', url: '/android' },
      { id: 22, title: 'آيفون', url: '/ios', children: [{ id: 221, title: 'آيفون برو', url: '/ios-pro' }] },
    ],
  },
  { id: 3, title: null, url: '/brands' },
];

beforeEach(() => {
  state.settings = {};
  query.data = [];
  query.isSuccess = true;
});

afterEach(cleanup);

const renderDrawer = () => render(<KamuiNavDrawer open onClose={() => {}} />);

describe('KamuiNavDrawer — Theme Editor settings', () => {
  it('renders the built-in Kamui links, icons, theme switch and secondary links by default', () => {
    const { container, getByText } = renderDrawer();
    const root = container.querySelector('#kamui-nav-drawer')!;
    expect(root.getAttribute('style')).toBeNull();
    expect(root.hasAttribute('data-kd-style')).toBe(false);
    expect(root.hasAttribute('data-kd-width')).toBe(false);
    expect(getByText('جميع الحسابات')).toBeTruthy();
    expect(container.querySelectorAll('.kamui-drawer__item-media').length).toBeGreaterThan(0);
    expect(container.querySelector('.kamui-drawer__theme-section')).toBeTruthy();
    expect(getByText('المفضلة')).toBeTruthy();
    expect(getByText('خدمة العملاء')).toBeTruthy();
    expect(container.querySelector('.kamui-drawer__brand img')?.getAttribute('src')).toBe(
      '/assets/kamui/icons/kamui-logo.webp'
    );
    // The store menu is not even requested in the built-in mode.
    expect(query.enabled).toBe(false);
  });

  it('hides icons, the theme switch, account links and support links when switched off', () => {
    state.settings = {
      kamui_drawer_show_category_icons: false,
      kamui_drawer_show_theme_switch: false,
      kamui_drawer_show_account_links: false,
      kamui_drawer_show_support: false,
    };
    const { container, queryByText } = renderDrawer();
    expect(container.querySelector('.kamui-drawer__item-media')).toBeNull();
    expect(container.querySelector('.kamui-drawer__theme-section')).toBeNull();
    expect(queryByText('المفضلة')).toBeNull();
    expect(queryByText('خدمة العملاء')).toBeNull();
    // Nothing left under the links, so no stray divider either.
    expect(container.querySelector('.kamui-drawer__divider')).toBeNull();
    expect(container.querySelector('.kamui-drawer__secondary')).toBeNull();
  });

  it('applies the drawer style and a clamped width as CSS hooks', () => {
    state.settings = { kamui_drawer_style: [{ value: 'solid' }], kamui_drawer_width: 900 };
    const { container } = renderDrawer();
    const root = container.querySelector('#kamui-nav-drawer') as HTMLElement;
    expect(root.getAttribute('data-kd-style')).toBe('solid');
    expect(root.style.getPropertyValue('--kd-width')).toBe('560px');
  });

  it("lists the store's Salla header menu when selected, with menu images and sub-items", () => {
    state.settings = { kamui_drawer_links_source: 'salla' };
    query.data = menuItems;
    const { container, getByText, queryByText } = renderDrawer();
    expect(query.enabled).toBe(true);
    expect(queryByText('جميع الحسابات')).toBeNull();
    expect(getByText('العروض').closest('a')?.getAttribute('href')).toBe('/offers');
    // Menu image as the row icon; the image-less row keeps an alignment spacer.
    expect(container.querySelector('img.kamui-drawer__item-img')?.getAttribute('src')).toBe(
      'https://cdn.salla.sa/offers.png'
    );
    expect(container.querySelector('.kamui-drawer__item-media--empty')).toBeTruthy();
    // Untitled items are dropped.
    expect(container.querySelectorAll('.kamui-drawer__list > li')).toHaveLength(2);

    fireEvent.click(getByText('الحسابات'));
    const subLinks = Array.from(container.querySelectorAll('.kamui-drawer__sublink')).map((a) =>
      a.getAttribute('href')
    );
    expect(subLinks).toEqual(['/accounts', '/android', '/ios', '/ios-pro']);
  });

  it('falls back to the built-in links when the store menu is empty', () => {
    state.settings = { kamui_drawer_links_source: 'salla' };
    query.data = [];
    const { getByText } = renderDrawer();
    expect(getByText('جميع الحسابات')).toBeTruthy();
  });

  it('uses the shared brand settings in the drawer head', () => {
    state.settings = { kamui_logo_source: 'store', kamui_brand_subtitle: '' };
    const { container } = renderDrawer();
    const img = container.querySelector('.kamui-drawer__brand img')!;
    expect(img.getAttribute('src')).toBe('/store-logo.png');
    expect(img.className).toContain('kamui-brand__logo--fit');
    expect(container.querySelector('.kamui-drawer__brand .kamui-brand__sub')).toBeNull();
  });
});
