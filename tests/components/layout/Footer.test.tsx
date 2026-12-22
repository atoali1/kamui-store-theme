import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Footer } from '../../../app/components/layout/Footer';

const state = {
  store: {} as Record<string, unknown>,
  theme: { settings: {} as Record<string, unknown> },
  footerMenu: [] as unknown[],
  /** Makes `ImageModal` suspend, as the engine's lazy one does until its code loads. */
  modalPending: false,
  themeIsDark: false,
};

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: state.store, theme: state.theme }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ locale: 'en', t: (_k: string, fb?: string) => fb ?? _k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks', () => ({
  HookSlot: ({ fallback }: { fallback?: unknown }) => <>{fallback as never}</>,
  useIsClient: () => true,
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children?: unknown }) => (
    <a href={to} className={className}>
      {children as never}
    </a>
  ),
}));
vi.mock('../../../app/hooks/useKamuiTheme', () => ({
  useKamuiTheme: () => ({ isDark: state.themeIsDark }),
}));
vi.mock('@salla.sa/twilight-theme-engine/modal', () => ({
  ImageModal: () => {
    if (state.modalPending) throw new Promise(() => {});
    return null;
  },
}));
vi.mock('@salla.sa/twilight-theme-engine/layout', () => ({ MadeWithSalla: () => null }));
vi.mock('@salla.sa/twilight-theme-engine/api/menu', () => ({
  menu: { footer: async () => state.footerMenu },
}));
vi.mock('@salla.sa/twilight-components-react/apps-icons', () => ({ SallaAppsIcons: () => null }));
vi.mock('@salla.sa/twilight-components-react/trust-badges', () => ({
  SallaTrustBadges: ({ dark }: { dark?: boolean }) => (
    <div data-testid="certificate" data-dark={String(!!dark)} />
  ),
}));
vi.mock('@salla.sa/twilight-components-react/payments', () => ({
  SallaPayments: () => <div data-testid="payments" />,
}));

function renderFooter() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Footer />
    </QueryClientProvider>
  );
}

const rows = () =>
  [...document.querySelectorAll('.kamui-contacts__row')].map((row) => row.getAttribute('href'));

const socialLinks = () =>
  [...(screen.queryByTestId('kamui-footer-social')?.querySelectorAll('a') ?? [])].map((a) =>
    a.getAttribute('href')
  );

beforeEach(() => {
  state.store = {
    name: 'Acme',
    contacts: { whatsapp: '+966500000000', email: 'a@b.c' },
    social: { instagram: 'https://www.instagram.com/acme' },
  };
  state.theme = { settings: {} };
  state.footerMenu = [{ id: 1, title: 'About', url: '/about' }];
  state.modalPending = false;
  state.themeIsDark = false;
});

describe('Footer', () => {
  // The tax certificate's modal is lazy. Its own boundary keeps the footer from waiting on it,
  // now that the footer hydrates with the page instead of in a boundary of its own.
  it('renders while the tax certificate modal is still loading', () => {
    state.store = {
      ...state.store,
      settings: { tax: { number: '300000000000003', certificate: 'https://cdn.test/c.png' } },
    };
    state.modalPending = true;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const html = renderToString(
      <QueryClientProvider client={client}>
        <Footer />
      </QueryClientProvider>
    );

    expect(html).toContain('store-footer');
    expect(html).toContain('300000000000003');
  });

  it('lists the store contacts in their own column, WhatsApp as a card', () => {
    renderFooter();
    const column = screen.getByTestId('store-footer-contact');
    expect(column.textContent).toContain('Contact us');
    expect(rows()).toEqual(['mailto:a@b.c']);
    const card = screen.getByTestId('kamui-footer-whatsapp');
    expect(card.getAttribute('href')).toBe('https://wa.me/966500000000');
    expect(card.textContent).toContain('+966 50 000 0000');
  });

  it('offers a call, not the number again, when the mobile is the WhatsApp number', () => {
    state.store = { name: 'Acme', contacts: { whatsapp: '+966500000000', mobile: '0500000000' } };
    renderFooter();
    expect(rows()).toEqual(['tel:0500000000']);
    expect(document.querySelector('.kamui-contacts__row--call')?.textContent).toContain(
      'kamui.contact.call'
    );
  });

  it('keeps the WhatsApp card when the store has no contacts', () => {
    state.store = { name: 'Acme', contacts: {} };
    renderFooter();
    expect(rows()).toEqual([]);
    expect(screen.getByTestId('kamui-footer-whatsapp')).toBeTruthy();
  });

  it("shows the theme's texts instead of the demo store's", () => {
    state.store = { name: 'متجر رائد', description: '<p>ثيم رائد من سلة</p>' };
    const { container } = renderFooter();
    expect(screen.getByTestId('store-footer-desc').textContent).toBe('kamui.footer.description');
    expect(container.querySelector('.copyright-text')?.textContent).toContain('kamui.brand.name');
  });

  it('shows the white certificate logo on every dark footer', () => {
    const dark = () => screen.getByTestId('certificate').getAttribute('data-dark');
    const light = renderFooter();
    expect(dark()).toBe('false');
    light.unmount();

    state.themeIsDark = true;
    const darkTheme = renderFooter();
    expect(dark()).toBe('true');
    darkTheme.unmount();

    state.themeIsDark = false;
    state.theme = { settings: { footer_is_dark: true } };
    renderFooter();
    expect(dark()).toBe('true');
  });

  it('keeps the important links column when the footer menu has links', async () => {
    renderFooter();
    await waitFor(() => expect(screen.getByText('Important links')).toBeTruthy());
    expect(screen.getByText('About').getAttribute('href')).toBe('/about');
  });

  it('has no important links heading over an empty footer menu, nor before it loads', async () => {
    state.footerMenu = [];
    renderFooter();
    expect(screen.queryByText('Important links')).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText('Important links')).toBeNull();
  });

  it('keeps the contacts and the menu, without headings, in the centered layout', async () => {
    state.theme = { settings: { footer_layout: 'centered' } };
    renderFooter();
    expect(rows()).toEqual(['mailto:a@b.c']);
    await waitFor(() => expect(screen.getByText('About')).toBeTruthy());
    expect(screen.queryByText('Important links')).toBeNull();
    expect(screen.queryByText('Contact us')).toBeNull();
  });
});

describe('Footer Theme Editor settings', () => {
  const footerRoot = (container: HTMLElement) =>
    container.querySelector('.store-footer') as HTMLElement;

  it('adds no overrides when nothing is configured', () => {
    const { container } = renderFooter();
    expect(footerRoot(container).getAttribute('style')).toBeNull();
    expect(socialLinks()).toEqual(['https://www.instagram.com/acme']);
    expect(screen.getByTestId('payments')).toBeTruthy();
    expect(screen.getByTestId('store-footer-logo').getAttribute('src')).toBe(
      '/assets/kamui/icons/kamui-logo.webp'
    );
  });

  it('keeps default-valued colours and logo size as no-ops', () => {
    state.theme = {
      settings: {
        kamui_footer_bg_light: '#F1F3F8',
        kamui_footer_text_dark: '#b8adb7',
        kamui_footer_accent: '#b91c1c',
        kamui_footer_logo_size: 46,
      },
    };
    const { container } = renderFooter();
    expect(footerRoot(container).getAttribute('style')).toBeNull();
  });

  it('exposes changed colours and logo size as CSS variables', () => {
    state.theme = {
      settings: {
        kamui_footer_bg_light: '#ffffff',
        kamui_footer_text_light: '#111111',
        kamui_footer_bg_dark: '#000000',
        kamui_footer_text_dark: '#eeeeee',
        kamui_footer_accent: '#2563eb',
        kamui_footer_logo_size: '64',
      },
    };
    const { container } = renderFooter();
    const root = footerRoot(container);
    expect(root.style.getPropertyValue('--kamui-footer-bg-light')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--kamui-footer-text-light')).toBe('#111111');
    expect(root.style.getPropertyValue('--kamui-footer-bg-dark')).toBe('#000000');
    expect(root.style.getPropertyValue('--kamui-footer-text-dark')).toBe('#eeeeee');
    expect(root.style.getPropertyValue('--kamui-footer-accent')).toBe('#2563eb');
    expect(root.style.getPropertyValue('--kamui-footer-logo-size')).toBe('64px');
  });

  it('ignores a colour that is not a safe CSS colour', () => {
    state.theme = { settings: { kamui_footer_accent: 'red;background:url(x)' } };
    const { container } = renderFooter();
    expect(footerRoot(container).getAttribute('style')).toBeNull();
  });

  it('shows the merchant description in the current language instead of the store one', () => {
    state.store = { ...state.store, description: '<b>Store HTML</b>' };
    state.theme = { settings: { kamui_footer_description: { ar: 'وصف', en: 'Custom about text' } } };
    renderFooter();
    expect(screen.getByTestId('store-footer-desc').textContent).toBe('Custom about text');
    expect(screen.queryByText('Store HTML')).toBeNull();
  });

  it('uses the merchant logo, with a dark-theme variant when one is uploaded', () => {
    state.theme = {
      settings: {
        kamui_footer_logo: 'https://cdn.test/light.png',
        kamui_footer_logo_dark: 'https://cdn.test/dark.png',
      },
    };
    renderFooter();
    const light = screen.getByTestId('store-footer-logo');
    expect(light.getAttribute('src')).toBe('https://cdn.test/light.png');
    expect(light.className).toContain('kamui-footer-logo--light');
    expect(light.className).toContain('kamui-brand__logo--custom');
    expect(screen.getByTestId('store-footer-logo-dark').getAttribute('src')).toBe(
      'https://cdn.test/dark.png'
    );
  });

  it('renders a single logo when only the light one is uploaded', () => {
    state.theme = { settings: { kamui_footer_logo: '/logo.png' } };
    renderFooter();
    expect(screen.getByTestId('store-footer-logo').getAttribute('src')).toBe('/logo.png');
    expect(screen.queryByTestId('store-footer-logo-dark')).toBeNull();
  });

  it('shows the merchant\'s own WhatsApp number, text and label on the card', () => {
    state.theme = {
      settings: {
        kamui_whatsapp_number: '+966 50 123 4567',
        kamui_whatsapp_message: 'مرحبا كاموي',
        kamui_whatsapp_label: { ar: 'واتساب', en: 'Chat with us' },
      },
    };
    renderFooter();
    const card = screen.getByTestId('kamui-footer-whatsapp');
    expect(card.getAttribute('href')).toBe(
      `https://wa.me/966501234567?text=${encodeURIComponent('مرحبا كاموي')}`
    );
    expect(card.textContent).toContain('Chat with us');
    expect(card.textContent).toContain('+966 50 123 4567');
    expect(rows()).toEqual(['mailto:a@b.c']);
  });

  it('renders only the support details that are set', () => {
    state.theme = {
      settings: { kamui_support_email: 'help@kamui.test', kamui_support_hours: '10am - 2am' },
    };
    renderFooter();
    expect(rows()).toContain('mailto:help@kamui.test');
    expect(screen.getByTestId('kamui-support-hours').textContent).toContain('10am - 2am');
    expect(screen.queryByTestId('kamui-support-note')).toBeNull();
  });

  it('drops an invalid support e-mail', () => {
    state.theme = { settings: { kamui_support_email: 'not-an-email' } };
    renderFooter();
    expect(rows()).toEqual(['mailto:a@b.c']);
  });

  it('keeps the contacts column for support details alone', () => {
    state.store = { name: 'Acme', contacts: {} };
    state.theme = { settings: { kamui_support_note: 'We reply within the hour' } };
    renderFooter();
    expect(screen.getByTestId('store-footer-contact').textContent).toContain(
      'We reply within the hour'
    );
  });

  it('switches the social links between store, custom and both', () => {
    const social = {
      kamui_social_instagram: 'https://instagram.com/kamui',
      kamui_social_x: '@kamui',
      kamui_social_telegram: 'javascript:alert(1)',
    };
    const store = 'https://www.instagram.com/acme';
    const custom = ['https://instagram.com/kamui', 'https://x.com/kamui'];

    state.theme = { settings: { ...social, kamui_social_source: 'store' } };
    const first = renderFooter();
    expect(socialLinks()).toEqual([store]);
    expect(screen.getByLabelText('Instagram')).toBeTruthy();
    first.unmount();

    state.theme = { settings: { ...social, kamui_social_source: [{ value: 'custom' }] } };
    const second = renderFooter();
    expect(socialLinks()).toEqual(custom);
    second.unmount();

    // "Both" shows an account named in both places once.
    state.store = { ...state.store, social: { instagram: store, twitter: 'https://x.com/kamui' } };
    state.theme = { settings: { ...social, kamui_social_source: { value: 'both' } } };
    renderFooter();
    expect(socialLinks()).toEqual([store, 'https://x.com/kamui', 'https://instagram.com/kamui']);
  });

  it('hides each section the merchant switches off', async () => {
    state.store = {
      ...state.store,
      settings: { tax: { number: '300000000000003' } },
    };
    state.theme = {
      settings: {
        kamui_footer_show_about: false,
        kamui_footer_show_links: false,
        kamui_footer_show_contact: '0',
        kamui_footer_show_social: false,
        kamui_footer_show_payments: false,
      },
    };
    renderFooter();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByTestId('store-footer-links')).toBeNull();
    expect(screen.queryByTestId('store-footer-brand')).toBeNull();
    expect(screen.queryByTestId('store-footer-logo')).toBeNull();
    expect(screen.queryByTestId('store-footer-contact')).toBeNull();
    expect(socialLinks()).toEqual([]);
    expect(screen.queryByTestId('store-footer-tax')).toBeNull();
    expect(screen.queryByTestId('payments')).toBeNull();
  });

  it('keeps the brand column for social links when the about section is hidden', () => {
    state.theme = { settings: { kamui_footer_show_about: false } };
    renderFooter();
    expect(screen.getByTestId('store-footer-brand')).toBeTruthy();
    expect(screen.queryByTestId('store-footer-logo')).toBeNull();
    expect(socialLinks()).toHaveLength(1);
  });

  it('renders the columns in the chosen order', async () => {
    const order = (container: HTMLElement) =>
      [...(container.querySelector('.store-footer__columns')?.children ?? [])].map(
        (el) => el.getAttribute('data-testid')
      );

    const first = renderFooter();
    await waitFor(() => expect(screen.getByTestId('store-footer-links')).toBeTruthy());
    expect(order(first.container)).toEqual([
      'store-footer-brand',
      'store-footer-links',
      'store-footer-contact',
    ]);
    first.unmount();

    state.theme = { settings: { kamui_footer_order: [{ value: 'contact-links-about' }] } };
    const second = renderFooter();
    await waitFor(() => expect(screen.getByTestId('store-footer-links')).toBeTruthy());
    expect(order(second.container)).toEqual([
      'store-footer-contact',
      'store-footer-links',
      'store-footer-brand',
    ]);
  });

  it('reads footer_layout from a dropdown value', () => {
    state.theme = { settings: { footer_layout: [{ value: 'centered' }] } };
    const { container } = renderFooter();
    expect(footerRoot(container).className).toContain('store-footer--centered');
  });
});
