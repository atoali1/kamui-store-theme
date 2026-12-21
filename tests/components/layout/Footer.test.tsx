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
  Link: ({ children }: { children?: unknown }) => <a>{children as never}</a>,
  Image: () => <img alt="" />,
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
vi.mock('@salla.sa/twilight-components-react/contacts', () => ({
  SallaContacts: ({
    isHeader,
    contacts,
  }: {
    isHeader?: boolean;
    contacts?: Record<string, unknown>;
  }) => (
    <div
      data-testid={isHeader ? 'contacts-row' : 'contacts-list'}
      data-keys={Object.keys(contacts ?? {}).join(',')}
    />
  ),
}));
vi.mock('@salla.sa/twilight-components-react/social', () => ({
  SallaSocial: () => <div data-testid="store-social" />,
}));
vi.mock('@salla.sa/twilight-components-react/menu', () => ({
  SallaMenu: () => <ul data-testid="footer-menu" />,
}));
vi.mock('@salla.sa/twilight-components-react/trust-badges', () => ({
  SallaTrustBadges: () => null,
}));
vi.mock('@salla.sa/twilight-components-react/payments', () => ({
  SallaPayments: () => <div data-testid="payments" />,
}));

function renderFooter(inSheet = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Footer inSheet={inSheet} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  state.store = { name: 'Acme', contacts: { whatsapp: '+966500000000', email: 'a@b.c' } };
  state.theme = { settings: {} };
  state.footerMenu = [{ id: 1, title: 'About', url: '/about' }];
  state.modalPending = false;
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

  it('lists the store contacts in their own column, not under the description', () => {
    renderFooter();
    expect(screen.getByText('Contact us')).toBeTruthy();
    expect(screen.getByTestId('contacts-list')).toBeTruthy();
    expect(screen.queryByTestId('contacts-row')).toBeNull();
  });

  it('drops the contacts column when the store has no contacts', () => {
    state.store = { name: 'Acme', contacts: {} };
    renderFooter();
    expect(screen.queryByText('Contact us')).toBeNull();
  });

  it('leaves the contacts column out of the account sheet', () => {
    renderFooter(true);
    expect(screen.queryByTestId('contacts-list')).toBeNull();
  });

  it('keeps the important links column when the footer menu has links', async () => {
    renderFooter();
    await waitFor(() => expect(screen.getByText('Important links')).toBeTruthy());
    expect(screen.getByTestId('footer-menu')).toBeTruthy();
  });

  it('drops the important links heading when the footer menu is empty', async () => {
    state.footerMenu = [];
    renderFooter();
    await waitFor(() => expect(screen.queryByText('Important links')).toBeNull());
  });

  it('keeps the compact contacts row in the centered layout', () => {
    state.theme = { settings: { footer_layout: 'centered' } };
    renderFooter();
    expect(screen.getByTestId('contacts-row')).toBeTruthy();
  });
});

describe('Footer Theme Editor settings', () => {
  const footerRoot = (container: HTMLElement) =>
    container.querySelector('.store-footer') as HTMLElement;

  it('adds no overrides when nothing is configured', () => {
    const { container } = renderFooter();
    const root = footerRoot(container);
    expect(root.getAttribute('style')).toBeNull();
    expect([...root.attributes].some((a) => a.name.startsWith('data-kamui-footer'))).toBe(false);
    expect(screen.getByTestId('store-social')).toBeTruthy();
    expect(screen.getByTestId('payments')).toBeTruthy();
    expect(screen.queryByTestId('kamui-footer-whatsapp')).toBeNull();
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

  it('exposes changed colours and logo size as CSS variables + data flags', () => {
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
    for (const flag of ['bg-light', 'text-light', 'bg-dark', 'text-dark', 'accent', 'logo-size']) {
      expect(root.hasAttribute(`data-kamui-footer-${flag}`)).toBe(true);
    }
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

  it('shows the WhatsApp card for a merchant number, with the store list minus WhatsApp', () => {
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
    expect(screen.getByTestId('contacts-list').getAttribute('data-keys')).toBe('email');
  });

  it('renders only the support details that are set', () => {
    state.theme = {
      settings: { kamui_support_email: 'help@kamui.test', kamui_support_hours: '10am - 2am' },
    };
    renderFooter();
    const support = screen.getByTestId('kamui-footer-support');
    expect(support.querySelector('a')?.getAttribute('href')).toBe('mailto:help@kamui.test');
    expect(support.textContent).toContain('10am - 2am');
    expect(support.querySelector('.kamui-footer-support__note')).toBeNull();
  });

  it('drops an invalid support e-mail', () => {
    state.theme = { settings: { kamui_support_email: 'not-an-email' } };
    renderFooter();
    expect(screen.queryByTestId('kamui-footer-support')).toBeNull();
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
    state.theme = { settings: { ...social, kamui_social_source: 'store' } };
    const first = renderFooter();
    expect(screen.getByTestId('store-social')).toBeTruthy();
    expect(screen.queryByTestId('kamui-footer-social')).toBeNull();
    first.unmount();

    state.theme = { settings: { ...social, kamui_social_source: [{ value: 'custom' }] } };
    const second = renderFooter();
    expect(screen.queryByTestId('store-social')).toBeNull();
    const links = [...screen.getByTestId('kamui-footer-social').querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'https://instagram.com/kamui',
      'https://x.com/kamui',
    ]);
    expect(links[0].getAttribute('aria-label')).toBe('Instagram');
    second.unmount();

    state.theme = { settings: { ...social, kamui_social_source: { value: 'both' } } };
    renderFooter();
    expect(screen.getByTestId('store-social')).toBeTruthy();
    expect(screen.getByTestId('kamui-footer-social')).toBeTruthy();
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
    await waitFor(() => expect(screen.queryByTestId('footer-menu')).toBeNull());
    expect(screen.queryByTestId('store-footer-brand')).toBeNull();
    expect(screen.queryByTestId('store-footer-logo')).toBeNull();
    expect(screen.queryByTestId('store-footer-contact')).toBeNull();
    expect(screen.queryByTestId('store-social')).toBeNull();
    expect(screen.queryByTestId('store-footer-tax')).toBeNull();
    expect(screen.queryByTestId('payments')).toBeNull();
  });

  it('keeps the brand column for social links when the about section is hidden', () => {
    state.theme = { settings: { kamui_footer_show_about: false } };
    renderFooter();
    expect(screen.getByTestId('store-footer-brand')).toBeTruthy();
    expect(screen.queryByTestId('store-footer-logo')).toBeNull();
    expect(screen.getByTestId('store-social')).toBeTruthy();
  });

  it('renders the columns in the chosen order', async () => {
    const order = (container: HTMLElement) =>
      [...(container.querySelector('.store-footer__inner > .container')?.children ?? [])].map(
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
