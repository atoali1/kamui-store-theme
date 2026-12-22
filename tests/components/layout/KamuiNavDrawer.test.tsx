import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { KamuiNavDrawer } from '../../../app/components/layout/KamuiNavDrawer';

const query: { data: unknown[] | undefined; isPending: boolean; enabled?: boolean } = {
  data: [],
  isPending: false,
};
const state = {
  settings: {} as Record<string, unknown>,
  storeSettings: {} as Record<string, unknown>,
  loggedIn: false,
};

vi.mock('@tanstack/react-query', () => ({
  useQuery: (opts: { enabled?: boolean }) => {
    query.enabled = opts.enabled;
    return query;
  },
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({
    t: (_k: string, fb?: string) => fb ?? _k,
    locale: 'ar',
    isRTL: true,
    languageName: 'العربية',
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({
    store: { name: 'Store', url: '/', logo: '/store-logo.png', settings: state.storeSettings },
    currency: { code: 'SAR' },
    theme: { settings: state.settings },
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useUser', () => ({
  useUser: () => ({ isLoggedIn: state.loggedIn }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/menu', () => ({
  menu: { queries: { header: () => ({ queryKey: ['menus', 'header'] }) } },
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className, onClick, target }: Record<string, unknown>) => (
    <a
      href={String(to)}
      className={className as string}
      target={target as string}
      onClick={(e) => {
        e.preventDefault();
        (onClick as (() => void) | undefined)?.();
      }}
    >
      {children as React.ReactNode}
    </a>
  ),
}));

vi.mock('@salla.sa/twilight-components-react/social', () => ({ SallaSocial: () => null }));
vi.mock('@salla.sa/twilight-components-react/user-menu', () => ({
  SallaUserMenu: () => <salla-user-menu />,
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
  state.storeSettings = {};
  state.loggedIn = false;
  query.data = menuItems;
  query.isPending = false;
});

afterEach(cleanup);

const renderDrawer = (onClose = () => {}) => render(<KamuiNavDrawer open onClose={onClose} />);
const drawer = () => document.querySelector('#kamui-nav-drawer') as HTMLElement;
const rowTitles = () =>
  Array.from(drawer().querySelectorAll('.kamui-drawer__list > li .kamui-drawer__label')).map(
    (el) => el.textContent
  );

describe('KamuiNavDrawer', () => {
  it("lists the store's own menu with its pictures and sub-items", () => {
    const { getByText } = renderDrawer();
    expect(query.enabled).toBe(true);
    expect(getByText('العروض').closest('a')?.getAttribute('href')).toBe('/offers');
    expect(drawer().querySelector('img[src="https://cdn.salla.sa/offers.png"]')).toBeTruthy();
    // The item without a title is dropped, and the offers page is not added a second time.
    expect(rowTitles().filter((title) => title === null || title === '')).toEqual([]);
    expect(rowTitles()).toContain('الحسابات');
    expect(drawer().querySelectorAll('a[href="/offers"]')).toHaveLength(1);

    const row = getByText('الحسابات').closest('button')!;
    const list = document.getElementById(row.getAttribute('aria-controls')!)!;
    expect(row.getAttribute('aria-expanded')).toBe('false');
    expect(list.hasAttribute('inert')).toBe(true);
    fireEvent.click(row);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(list.hasAttribute('inert')).toBe(false);
    expect(Array.from(list.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual([
      '/accounts',
      '/android',
      '/ios',
      '/ios-pro',
    ]);
  });

  it("shows Kamui's own categories only when the store menu is empty, and nothing made up while it loads", () => {
    query.data = [];
    const { unmount } = renderDrawer();
    expect(rowTitles()).toContain('حسابات الجواهر');
    unmount();

    query.data = undefined;
    query.isPending = true;
    renderDrawer();
    expect(rowTitles()).not.toContain('حسابات الجواهر');
    expect(drawer().querySelector('.kamui-drawer__skel')).toBeTruthy();
  });

  it('opens WhatsApp with a ready message for a custom account', () => {
    const { getByText } = renderDrawer();
    const link = getByText('طلب حساب مخصص').closest('a')!;
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/966560569948\?text=.+/);
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('closes on Escape, on the backdrop and after a link', () => {
    const onClose = vi.fn();
    const { getByText } = renderDrawer(onClose);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(drawer().querySelector('.kamui-drawer__backdrop')!);
    fireEvent.click(getByText('العروض'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('switches light, dark and automatic with the arrow keys too', () => {
    const { getByRole } = renderDrawer();
    const light = getByRole('radio', { name: 'فاتح' });
    act(() => light.click());
    expect(light.getAttribute('aria-checked')).toBe('true');
    // Arabic: the next option is to the left.
    fireEvent.keyDown(light, { key: 'ArrowLeft' });
    expect(getByRole('radio', { name: 'داكن' }).getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-kamui-theme')).toBe('dark');
    act(() => light.click());
  });

  it('offers language and currency only when the store has a choice of either', () => {
    const { queryByText, unmount } = renderDrawer();
    expect(queryByText('اللغة والعملة')).toBeNull();
    unmount();
    state.storeSettings = { currencies_enabled: true };
    const shown = renderDrawer();
    expect(shown.getByText('اللغة والعملة')).toBeTruthy();
  });
});

describe('KamuiNavDrawer — Theme Editor settings', () => {
  it('hides icons, the theme switch, account links and support links when switched off', () => {
    state.settings = {
      kamui_drawer_show_category_icons: false,
      kamui_drawer_show_theme_switch: false,
      kamui_drawer_show_account_links: false,
      kamui_drawer_show_support: false,
    };
    const { queryByText } = renderDrawer();
    expect(drawer().querySelector('.kamui-drawer__item-img')).toBeNull();
    expect(drawer().querySelector('.kamui-drawer__theme-section')).toBeNull();
    expect(queryByText('المفضلة')).toBeNull();
    expect(queryByText('خدمة العملاء')).toBeNull();
  });

  it('applies the drawer style and a clamped width as CSS hooks', () => {
    state.settings = { kamui_drawer_style: [{ value: 'solid' }], kamui_drawer_width: 900 };
    renderDrawer();
    expect(drawer().getAttribute('data-kd-style')).toBe('solid');
    expect(drawer().style.getPropertyValue('--kd-width')).toBe('560px');
  });

  it('uses the shared brand settings in the drawer head', () => {
    state.settings = { kamui_logo_source: 'store', kamui_brand_subtitle: '' };
    renderDrawer();
    const img = drawer().querySelector('.kamui-drawer__brand img')!;
    expect(img.getAttribute('src')).toBe('/store-logo.png');
    expect(img.className).toContain('kamui-brand__logo--fit');
    expect(drawer().querySelector('.kamui-drawer__brand .kamui-brand__sub')).toBeNull();
  });
});
