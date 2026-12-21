import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Header } from '../../../app/components/layout/Header';
import { HOME_ROUTE_ID } from '../../../app/lib/routeIds';

const state = {
  store: {
    url: '/',
    name: 'Acme',
    logo: 'logo.png',
    description: '<p>Handmade goods</p>',
    social: { twitter: 'https://x.com/acme' },
  } as Record<string, unknown>,
  theme: { settings: {} } as Record<string, unknown>,
  isHome: true,
  routeIds: [] as string[],
};

type RouterStateStub = {
  matches: { routeId: string }[];
};

vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (s: RouterStateStub) => unknown }) =>
    select({
      matches: state.routeIds.map((routeId) => ({ routeId })),
    }),
}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: state.store, theme: state.theme }),
  useIsHome: () => state.isHome,
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k }),
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks', () => ({
  HookSlot: ({ name }: { name: string }) => <div data-hook-slot={name} />,
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Image: (props: Record<string, unknown>) => (
    <img alt={String(props.alt ?? '')} src={String(props.src ?? '')} />
  ),
}));

vi.mock('../../../app/components/layout/HeaderMainMenu', () => ({
  HeaderMainMenu: () => <div data-testid="header-main-menu" />,
}));
vi.mock('../../../app/components/layout/HeaderNav', () => ({
  HeaderNav: ({ open }: { open: boolean }) => <nav data-testid="header-nav" data-open={open} />,
}));

const nav = { hasContent: true };
vi.mock('../../../app/hooks/useNavHasContent', () => ({
  useNavHasContent: () => nav.hasContent,
}));

vi.mock('../../../app/components/layout/PageAdvertisements', () => ({
  PageAdvertisements: () => <div data-testid="advertisement-bar-render" />,
}));
vi.mock('@salla.sa/twilight-components-react/search', () => ({
  SallaSearch: () => <salla-search />,
}));
vi.mock('@salla.sa/twilight-components-react/social', () => ({
  SallaSocial: () => <salla-social />,
}));
vi.mock('@salla.sa/twilight-components-react/user-menu', () => ({
  SallaUserMenu: () => <salla-user-menu />,
}));
vi.mock('@salla.sa/twilight-components-react/cart-summary', () => ({
  SallaCartSummary: ({ children }: { children?: React.ReactNode }) => (
    <salla-cart-summary>{children}</salla-cart-summary>
  ),
}));

beforeEach(() => {
  state.store = {
    url: '/',
    name: 'Acme',
    logo: 'logo.png',
    description: '<p>Handmade goods</p>',
    social: { twitter: 'https://x.com/acme' },
  };
  state.theme = { settings: { header_show_store_info: true } };
  state.isHome = true;
  state.routeIds = [];
  nav.hasContent = true;
});

afterEach(() => {
  document.documentElement.style.removeProperty('--app-safe-area-top');
  vi.unstubAllGlobals();
});

describe('Header', () => {
  it('renders the shell: logo, actions, search modal, cart, and the hook slots', () => {
    const { container, getAllByLabelText } = render(<Header />);
    expect(container.querySelector('header.site-header')).toBeTruthy();
    expect(container.querySelector('.site-header__brand img')).toBeTruthy();
    expect(container.querySelector('salla-user-menu')).toBeTruthy();
    expect(container.querySelector('salla-cart-summary')).toBeTruthy();
    expect(container.querySelector('salla-search')).toBeTruthy();
    // One search trigger, in the actions group opposite the menu button.
    expect(getAllByLabelText('Search')).toHaveLength(1);
    expect(container.querySelector('[data-hook-slot="header:start"]')).toBeTruthy();
    expect(container.querySelector('[data-hook-slot="header:end"]')).toBeTruthy();
  });

  it('names the logo link by the store name once', () => {
    const { container } = render(<Header />);
    const brand = container.querySelector('.site-header__brand')!;
    // The sr-only name is the link's name; the logo adds nothing (no "Acme logo").
    expect(brand.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(brand.querySelector('.sr-only')?.textContent).toBe('Acme');
  });

  it('drops the menu button when the menu would open empty', () => {
    nav.hasContent = false;
    const { container, queryByLabelText } = render(<Header />);
    expect(queryByLabelText('Menu')).toBeNull();
    // The cell stays, so the logo keeps its place.
    expect(container.querySelector('.site-header__nav-toggle')).toBeTruthy();
  });

  it('renders the store name, description and social links in the intro row', () => {
    state.routeIds = [HOME_ROUTE_ID];
    const { container } = render(<Header />);
    const intro = container.querySelector('.site-header__intro-inner');
    expect(intro?.querySelector('.site-header__intro-title')?.textContent).toBe('Acme');
    expect(container.querySelector('.site-header__intro-text')?.innerHTML).toContain(
      'Handmade goods'
    );
    expect(container.querySelector('.site-header__intro salla-social')).toBeTruthy();
  });

  it('hides the store info row when header_show_store_info is off', () => {
    state.routeIds = [HOME_ROUTE_ID];
    state.theme = { settings: { header_show_store_info: false } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeNull();
    expect(container.querySelector('header.site-header')).toBeTruthy();
  });

  it('hides the store info row when header_show_store_info is unset', () => {
    state.routeIds = [HOME_ROUTE_ID];
    state.theme = { settings: {} };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeNull();
  });

  it('leaves the store contacts to the footer, out of the intro row', () => {
    state.routeIds = [HOME_ROUTE_ID];
    state.store = { ...state.store, contacts: { phone: '+971500000000', email: 'hi@acme.test' } };
    const { container } = render(<Header />);
    const intro = container.querySelector('.site-header__intro');
    expect(intro).toBeTruthy();
    expect(intro?.querySelector('a[href^="tel:"], a[href^="mailto:"]')).toBeNull();
  });

  it("server-renders the store's phone and email in the default layout's top bar", () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    state.theme = { settings: { header_layout: 'default' } };
    state.store = { ...state.store, contacts: { phone: '8001111210', email: 'hi@acme.test' } };
    const { container } = render(<Header />);
    const contacts = container.querySelector('[data-testid="store-header-contacts"]')!;
    // Plain links, not a web component that fills in after the SDK loads.
    expect(contacts.tagName).toBe('DIV');
    expect(contacts.querySelector('a[href="tel:8001111210"]')?.textContent).toBe('8001111210');
    expect(contacts.querySelector('a[href="mailto:hi@acme.test"]')?.textContent).toBe('hi@acme.test');
  });

  it('leaves the contacts out of the top bar when the store has neither phone nor email', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    state.theme = { settings: { header_layout: 'default' } };
    state.store = { ...state.store, contacts: { whatsapp: '966500000000' } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__topnav')).toBeTruthy();
    expect(container.querySelector('[data-testid="store-header-contacts"]')).toBeNull();
  });

  it('omits the description block when the store has none', () => {
    state.routeIds = [HOME_ROUTE_ID];
    state.store.description = '';
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__intro-text')).toBeNull();
  });

  it('uses <h1> for the intro title on the homepage', () => {
    state.routeIds = [HOME_ROUTE_ID];
    const { container } = render(<Header />);
    expect(container.querySelector('h1.site-header__intro-title')?.textContent).toBe('Acme');
  });

  it('server-renders one <h1> on the homepage: the intro title when the row shows', () => {
    state.routeIds = [HOME_ROUTE_ID];
    const html = renderToString(<Header />);

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<h1 class="site-header__intro-title">Acme<\/h1>/);
  });

  it('server-renders one <h1> on the homepage: the store name in the logo link when the intro row is off', () => {
    state.theme = { settings: {} };
    state.routeIds = [HOME_ROUTE_ID];
    const html = renderToString(<Header />);

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/site-header__brand[^]*<h1 class="sr-only">Acme<\/h1>/);
  });

  it('leaves the <h1> to the page everywhere but the homepage', () => {
    state.theme = { settings: { header_show_store_info: true, header_store_info_home_only: false } };
    state.routeIds = ['/{-$locale}/cart'];
    state.isHome = false;
    const html = renderToString(<Header />);

    expect(html).not.toMatch(/<h1\b/);
    expect(html).toContain('<span class="sr-only">Acme</span>');
  });

  it('shows the store info row on the homepage only by default', () => {
    state.routeIds = [HOME_ROUTE_ID];
    const { container, rerender } = render(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeTruthy();

    state.routeIds = ['/{-$locale}/$slug/p{$id}'];
    state.isHome = false;
    rerender(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeNull();
  });

  it('shows the store info row on every page when home-only is off', () => {
    state.theme = { settings: { header_show_store_info: true, header_store_info_home_only: false } };
    state.routeIds = ['/{-$locale}/$slug/p{$id}'];
    state.isHome = false;
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeTruthy();
  });

  it('never shows the store info row in the default header layout', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    state.theme = { settings: { header_layout: 'default', header_store_info_home_only: false } };
    state.routeIds = [HOME_ROUTE_ID];
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__intro')).toBeNull();
  });

  it('opens the nav drawer when the menu button is clicked', () => {
    const { getByLabelText, getByTestId } = render(<Header />);
    const button = getByLabelText('Menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(getByTestId('header-nav').getAttribute('data-open')).toBe('true');
  });

  it('dispatches the search event when the search button is clicked', () => {
    const dispatch = vi.fn();
    (window as unknown as { salla: unknown }).salla = { event: { dispatch } };
    const { getByLabelText } = render(<Header />);
    fireEvent.click(getByLabelText('Search'));
    expect(dispatch).toHaveBeenCalledWith('search::open');
  });

  it('pins the bar on scroll by default (header_is_sticky unset)', () => {
    const { container } = render(<Header />);
    Object.defineProperty(window, 'scrollY', { value: 10, configurable: true });
    fireEvent.scroll(window);
    expect(container.querySelector('.site-header__bar.is-scrolled')).toBeTruthy();
  });

  it("pins the default layout at the Salla app's status bar line, and follows the inset", async () => {
    const margins: string[] = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(_cb: unknown, options: { rootMargin?: string }) {
          margins.push(options.rootMargin ?? '');
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    // Only the header's pin observer sets a top margin; other observers on the page don't.
    const pinMargins = () => margins.filter((m) => m.startsWith('-'));
    state.theme = { settings: { header_layout: 'default' } };
    document.documentElement.style.setProperty('--app-safe-area-top', '62px');
    render(<Header />);
    expect(pinMargins().at(-1)).toBe('-62px 0px 0px 0px');

    // The app reports a new inset: the engine rewrites the variable.
    await act(async () => {
      document.documentElement.style.setProperty('--app-safe-area-top', '47px');
    });
    expect(pinMargins().at(-1)).toBe('-47px 0px 0px 0px');
  });

  it("opens with the status-bar strip, before anything else in the header, hidden from screen readers", () => {
    const { container } = render(<Header />);
    const strip = container.querySelector('header')!.firstElementChild!;
    expect(strip.className).toBe('site-header__safe-area');
    expect(strip.getAttribute('aria-hidden')).toBe('true');
  });

  it('never pins the bar when header_is_sticky is disabled', () => {
    state.theme = { settings: { header_is_sticky: false } };
    const { container } = render(<Header />);
    Object.defineProperty(window, 'scrollY', { value: 10, configurable: true });
    fireEvent.scroll(window);
    expect(container.querySelector('.site-header__bar.is-scrolled')).toBeNull();
  });

  it('adds the product-page modifier from route match state, not the body class', () => {
    state.routeIds = ['/{-$locale}/$slug/p{$id}'];
    const { container } = render(<Header />);
    expect(container.querySelector('header.site-header--product')).toBeTruthy();
  });

  it('omits the product-page modifier on other routes', () => {
    state.routeIds = ['/{-$locale}/cart'];
    const { container } = render(<Header />);
    expect(container.querySelector('header.site-header--product')).toBeNull();
  });

  it('adds the home modifier from route match state, so it is in the SSR markup', () => {
    state.routeIds = ['/{-$locale}/'];
    const { container } = render(<Header />);
    expect(container.querySelector('header.site-header--home')).toBeTruthy();
  });

  it('omits the home modifier on other routes', () => {
    state.routeIds = ['/{-$locale}/cart'];
    const { container } = render(<Header />);
    expect(container.querySelector('header.site-header--home')).toBeNull();
  });

  it('reserves the social row when the store has social links', () => {
    state.routeIds = [HOME_ROUTE_ID];
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__social-slot.has-links')).toBeTruthy();
  });

  it('does not reserve the social row when the store has no social links', () => {
    state.routeIds = [HOME_ROUTE_ID];
    state.store = { ...state.store, social: { twitter: '' } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__social-slot')).toBeTruthy();
    expect(container.querySelector('.site-header__social-slot.has-links')).toBeNull();
  });

  it('does not reserve the social row for WhatsApp alone, which <salla-social> skips', () => {
    state.store = { ...state.store, social: { whatsapp: '966500000000' } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__social-slot.has-links')).toBeNull();
  });

  it("renders the engine's ad bar in the header's ad slot", () => {
    const { getByTestId } = render(<Header />);

    expect(getByTestId('advertisement-bar-render').closest('.site-header__ad')).not.toBeNull();
  });
});

describe('Header — Theme Editor settings (group "header")', () => {
  it('keeps the original Kamui header when no header setting is saved', () => {
    state.theme = { settings: {} };
    const { container, getByLabelText } = render(<Header />);
    const header = container.querySelector('header.kamui-header')!;
    // No styling hook at all, so the built-in stylesheet applies untouched.
    expect(Array.from(header.attributes).some((a) => a.name.startsWith('data-kh-'))).toBe(false);
    expect(header.getAttribute('style')).toBeNull();
    const logo = container.querySelector('.site-header__brand img.kamui-brand__logo')!;
    expect(logo.getAttribute('src')).toBe('/assets/kamui/icons/kamui-logo.webp');
    expect(logo.classList.contains('kamui-brand__logo--fit')).toBe(false);
    expect(container.querySelector('.kamui-brand__name')?.textContent).toBe('KAMUI STORE');
    expect(container.querySelector('.kamui-brand__accent')?.textContent).toBe('STORE');
    expect(container.querySelector('.kamui-brand__sub')?.textContent).toBe('كاموي ستور');
    expect(container.querySelector('.kamui-menu-btn__label')?.textContent).toBe('القائمة');
    expect(getByLabelText('تبديل المظهر')).toBeTruthy();
    expect(getByLabelText('Search')).toBeTruthy();
    expect(container.querySelector('salla-user-menu')).toBeTruthy();
    expect(container.querySelector('salla-cart-summary')).toBeTruthy();
  });

  it('treats settings saved at their default values as unset', () => {
    state.theme = {
      settings: {
        kamui_header_bg_light: '#FFFFFF',
        kamui_header_bg_dark: '#1e1b22',
        kamui_header_transparency: [{ value: 'glass' }],
        kamui_header_blur: true,
        kamui_header_border: true,
        kamui_logo_size_desktop: 38,
        kamui_logo_size_mobile: '30',
        kamui_logo_source: 'kamui',
      },
    };
    const { container } = render(<Header />);
    const header = container.querySelector('header.kamui-header')!;
    expect(Array.from(header.attributes).some((a) => a.name.startsWith('data-kh-'))).toBe(false);
  });

  it('hides search, account, cart, the theme toggle and the menu label when switched off', () => {
    state.theme = {
      settings: {
        kamui_header_show_search: false,
        kamui_header_show_account: false,
        kamui_header_show_cart: false,
        kamui_header_show_theme_toggle: false,
        kamui_header_show_menu_label: false,
      },
    };
    const { container, queryByLabelText, getByLabelText } = render(<Header />);
    expect(queryByLabelText('Search')).toBeNull();
    expect(queryByLabelText('تبديل المظهر')).toBeNull();
    expect(container.querySelector('salla-user-menu')).toBeNull();
    expect(container.querySelector('salla-cart-summary')).toBeNull();
    expect(container.querySelector('.kamui-menu-btn__label')).toBeNull();
    expect(getByLabelText('Menu').classList.contains('kamui-menu-btn--icon-only')).toBe(true);
    // The Salla search modal stays mounted for the mobile bottom bar.
    expect(container.querySelector('salla-search')).toBeTruthy();
  });

  it('uses an uploaded custom logo (and a dark-mode variant) when selected', () => {
    state.theme = {
      settings: {
        kamui_logo_source: [{ value: 'custom' }],
        kamui_logo_image: 'https://cdn.salla.sa/logo-light.png',
        kamui_logo_image_dark: 'https://cdn.salla.sa/logo-dark.png',
      },
    };
    const { container } = render(<Header />);
    const imgs = container.querySelectorAll('.site-header__brand img.kamui-brand__logo');
    expect(imgs).toHaveLength(2);
    expect(imgs[0].getAttribute('src')).toBe('https://cdn.salla.sa/logo-light.png');
    expect(imgs[0].className).toContain('kamui-brand__logo--fit');
    expect(imgs[0].className).toContain('kamui-brand__logo--light');
    expect(imgs[1].getAttribute('src')).toBe('https://cdn.salla.sa/logo-dark.png');
    expect(imgs[1].className).toContain('kamui-brand__logo--dark');
    expect(container.querySelector('header')!.hasAttribute('data-kh-logo-size')).toBe(true);
  });

  it('falls back to the Kamui artwork when "custom" has no image uploaded', () => {
    state.theme = { settings: { kamui_logo_source: 'custom', kamui_logo_image: '' } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__brand img')?.getAttribute('src')).toBe(
      '/assets/kamui/icons/kamui-logo.webp'
    );
  });

  it("uses the store's Salla logo when selected", () => {
    state.theme = { settings: { kamui_logo_source: 'store' } };
    const { container } = render(<Header />);
    expect(container.querySelector('.site-header__brand img')?.getAttribute('src')).toBe(
      'logo.png'
    );
  });

  it('renders the merchant brand text, or hides it', () => {
    state.theme = {
      settings: { kamui_brand_name: 'ACME', kamui_brand_accent: '', kamui_brand_subtitle: 'متجر' },
    };
    const { container, unmount } = render(<Header />);
    expect(container.querySelector('.kamui-brand__name')?.textContent).toBe('ACME');
    expect(container.querySelector('.kamui-brand__accent')).toBeNull();
    expect(container.querySelector('.kamui-brand__sub')?.textContent).toBe('متجر');
    unmount();

    state.theme = { settings: { kamui_brand_text_visible: false } };
    const hidden = render(<Header />);
    expect(hidden.container.querySelector('.kamui-brand__text')).toBeNull();
    // The link keeps its accessible store name.
    expect(hidden.container.querySelector('.site-header__brand .sr-only')?.textContent).toBe('Acme');
  });

  it('exposes logo sizes, colours, transparency, blur and border as CSS hooks', () => {
    state.theme = {
      settings: {
        kamui_logo_size_desktop: 200,
        kamui_logo_size_mobile: '26',
        kamui_header_bg_light: '#f5f0e6',
        kamui_header_transparency: 'solid',
        kamui_header_blur: false,
        kamui_header_border: false,
      },
    };
    const { container } = render(<Header />);
    const header = container.querySelector('header') as HTMLElement;
    expect(header.getAttribute('data-kh-bg')).toBe('solid');
    expect(header.style.getPropertyValue('--kh-bg-light')).toBe('#f5f0e6');
    expect(header.style.getPropertyValue('--kh-bg-dark')).toBe('#1e1b22');
    expect(header.getAttribute('data-kh-blur')).toBe('off');
    expect(header.getAttribute('data-kh-border')).toBe('off');
    // Clamped to the documented 24–80px range.
    expect(header.style.getPropertyValue('--kh-logo-d')).toBe('80px');
    expect(header.style.getPropertyValue('--kh-logo-m')).toBe('26px');
  });

  it('ignores an invalid colour value', () => {
    state.theme = { settings: { kamui_header_bg_light: 'red; background: url(x)' } };
    const { container } = render(<Header />);
    expect(container.querySelector('header')!.hasAttribute('data-kh-bg')).toBe(false);
  });

  it('does not pin the bar when header_is_sticky is off', () => {
    state.theme = { settings: { header_is_sticky: false } };
    const { container } = render(<Header />);
    Object.defineProperty(window, 'scrollY', { value: 600, configurable: true });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(container.querySelector('.site-header__bar.is-scrolled')).toBeNull();
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('slides the pinned bar away while scrolling down when kamui_header_hide_on_scroll is on', () => {
    state.theme = { settings: { kamui_header_hide_on_scroll: true } };
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    const { container } = render(<Header />);
    expect(container.querySelector('header')!.hasAttribute('data-kh-hide-on-scroll')).toBe(true);
    const scrollTo = (y: number) =>
      act(() => {
        Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
        window.dispatchEvent(new Event('scroll'));
      });

    scrollTo(400);
    expect(container.querySelector('.site-header__bar.is-scrolled.is-scroll-hidden')).toBeTruthy();
    scrollTo(300);
    expect(container.querySelector('.site-header__bar.is-scrolled')).toBeTruthy();
    expect(container.querySelector('.site-header__bar.is-scroll-hidden')).toBeNull();
    scrollTo(0);
  });

  it('never hides the bar on scroll by default', () => {
    state.theme = { settings: {} };
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    const { container } = render(<Header />);
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 500, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(container.querySelector('.site-header__bar.is-scrolled')).toBeTruthy();
    expect(container.querySelector('.site-header__bar.is-scroll-hidden')).toBeNull();
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
  });
});
