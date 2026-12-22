import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { KamuiAnnouncementBar } from '../../../app/components/layout/KamuiAnnouncementBar';

const state = {
  settings: {} as Record<string, unknown>,
  store: { settings: {} } as Record<string, unknown>,
};

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({
    theme: { settings: state.settings },
    store: state.store,
    currency: { code: 'SAR', symbol: 'ر.س' },
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({
    t: (_k: string, fb?: string) => fb ?? _k,
    locale: 'ar',
    languageName: 'العربية',
  }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: Record<string, unknown>) => (
    <a href={String(to)} className={className as string}>
      {children as React.ReactNode}
    </a>
  ),
}));

beforeEach(() => {
  state.settings = {};
  state.store = { settings: {} };
  window.sessionStorage.clear();
});

afterEach(cleanup);

describe('KamuiAnnouncementBar', () => {
  it('renders the original bar with no settings saved', () => {
    const { container } = render(<KamuiAnnouncementBar />);
    const bar = container.querySelector('.kamui-announcement')!;
    expect(bar).toBeTruthy();
    expect(bar.getAttribute('style')).toBeNull();
    expect(Array.from(bar.attributes).some((a) => a.name.startsWith('data-ka-'))).toBe(false);
    const link = bar.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://wa.me/966560569948');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(bar.querySelector('.kamui-announcement__close')).toBeTruthy();
  });

  it('uses the merchant text and link, opening internal links in the same tab', () => {
    state.settings = { announcement_text: 'شحن فوري', announcement_url: '/products?offers=1' };
    const { container } = render(<KamuiAnnouncementBar />);
    expect(container.querySelector('.kamui-announcement__text')?.textContent).toBe('شحن فوري');
    const link = container.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/products?offers=1');
    expect(link.getAttribute('target')).toBeNull();
  });

  it('rejects unsafe link schemes', () => {
    state.settings = { announcement_url: 'javascript:alert(1)' };
    const { container } = render(<KamuiAnnouncementBar />);
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://wa.me/966560569948');
  });

  it('is hidden when announcement_enabled is off', () => {
    state.settings = { announcement_enabled: false };
    const { container } = render(<KamuiAnnouncementBar />);
    expect(container.querySelector('.kamui-announcement')).toBeNull();
  });

  it('dismisses for the session by default', () => {
    const { container } = render(<KamuiAnnouncementBar />);
    fireEvent.click(container.querySelector('.kamui-announcement__close')!);
    expect(container.querySelector('.kamui-announcement')).toBeNull();
    expect(window.sessionStorage.getItem('kamui_announcement_dismissed')).toBe('1');
  });

  it('cannot be closed when announcement_dismissible is off, even after an earlier dismissal', () => {
    window.sessionStorage.setItem('kamui_announcement_dismissed', '1');
    state.settings = { announcement_dismissible: false };
    const { container } = render(<KamuiAnnouncementBar />);
    expect(container.querySelector('.kamui-announcement')).toBeTruthy();
    expect(container.querySelector('.kamui-announcement__close')).toBeNull();
  });

  it('applies custom colours and the mobile visibility switch as CSS hooks', () => {
    state.settings = {
      announcement_bg_color: '#0f766e',
      announcement_text_color: '#111111',
      announcement_mobile_visible: false,
    };
    const { container } = render(<KamuiAnnouncementBar />);
    const bar = container.querySelector('.kamui-announcement') as HTMLElement;
    expect(bar.hasAttribute('data-ka-bg')).toBe(true);
    expect(bar.style.getPropertyValue('--ka-bg')).toBe('#0f766e');
    expect(bar.hasAttribute('data-ka-text')).toBe(true);
    expect(bar.style.getPropertyValue('--ka-text')).toBe('#111111');
    expect(bar.getAttribute('data-ka-mobile')).toBe('off');
  });

  it('keeps the original gradient when the colours equal their defaults', () => {
    state.settings = { announcement_bg_color: '#B91C1C', announcement_text_color: '#ffffff' };
    const { container } = render(<KamuiAnnouncementBar />);
    const bar = container.querySelector('.kamui-announcement')!;
    expect(bar.hasAttribute('data-ka-bg')).toBe(false);
    expect(bar.hasAttribute('data-ka-text')).toBe(false);
  });

  it('offers the language and currency only when the store has a choice of either', () => {
    const { container, unmount } = render(<KamuiAnnouncementBar />);
    expect(container.querySelector('.kamui-announcement__locale')).toBeNull();
    unmount();

    state.store = { settings: { currencies_enabled: true } };
    const shown = render(<KamuiAnnouncementBar />);
    expect(shown.getByRole('button', { name: /اللغة والعملة: العربية SAR/ })).toBeTruthy();
  });
});
