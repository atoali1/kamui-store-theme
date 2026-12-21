import { describe, it, expect } from 'vitest';
import {
  readFooterSettings,
  socialUrl,
  whatsappUrl,
} from '../../app/lib/theme/kamuiFooterSettings';

describe('whatsappUrl', () => {
  it('builds a wa.me link from a number in any format', () => {
    expect(whatsappUrl('+966 56 056 9948')).toBe('https://wa.me/966560569948');
    expect(whatsappUrl('00966-56-056-9948')).toBe('https://wa.me/966560569948');
  });

  it('keeps a full link and appends the encoded message', () => {
    expect(whatsappUrl('https://wa.me/1', 'a b')).toBe('https://wa.me/1?text=a%20b');
    expect(whatsappUrl('https://api.whatsapp.com/send?phone=1', 'x')).toBe(
      'https://api.whatsapp.com/send?phone=1&text=x'
    );
  });

  it('returns nothing for text without digits', () => {
    expect(whatsappUrl('call us')).toBe('');
  });
});

describe('socialUrl', () => {
  it('accepts URLs, bare domains and handles', () => {
    expect(socialUrl('instagram', 'https://instagram.com/k')).toBe('https://instagram.com/k');
    expect(socialUrl('youtube', 'youtube.com/@k')).toBe('https://youtube.com/@k');
    expect(socialUrl('tiktok', '@kamui')).toBe('https://www.tiktok.com/@kamui');
    expect(socialUrl('telegram', 'kamui_store')).toBe('https://t.me/kamui_store');
  });

  it('rejects other schemes and junk', () => {
    expect(socialUrl('x', 'javascript:alert(1)')).toBe('');
    expect(socialUrl('x', 'two words')).toBe('');
    expect(socialUrl('x', '')).toBe('');
  });
});

describe('readFooterSettings', () => {
  it('falls back to the Kamui footer for empty settings', () => {
    const s = readFooterSettings({});
    expect(s.layout).toBe('columns');
    expect(s.isDark).toBe(false);
    expect(s.order).toEqual(['about', 'links', 'contact']);
    expect(s.socialSource).toBe('store');
    expect(s.logoSize).toBeNull();
    expect(s.whatsapp).toEqual({
      display: '+966 56 056 9948',
      url: 'https://wa.me/966560569948',
      label: 'واتساب خدمة العملاء',
      custom: false,
    });
    expect(Object.values(s.colors).every((c) => c === '')).toBe(true);
    expect(Object.values(s.show).every(Boolean)).toBe(true);
  });

  it('treats an empty WhatsApp number as the default one', () => {
    const s = readFooterSettings({ kamui_whatsapp_number: '' });
    expect(s.whatsapp.url).toBe('https://wa.me/966560569948');
    expect(s.whatsapp.custom).toBe(false);
  });

  it('clamps the logo size', () => {
    expect(readFooterSettings({ kamui_footer_logo_size: 5000 }).logoSize).toBe(200);
  });

  it('rejects non-image logo values', () => {
    expect(readFooterSettings({ kamui_footer_logo: 'javascript:alert(1)' }).logo).toBe('');
  });

  it('honours footer_is_dark', () => {
    expect(readFooterSettings({ footer_is_dark: true }).isDark).toBe(true);
  });
});
