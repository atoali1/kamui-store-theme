import { describe, it, expect } from 'vitest';
import {
  footerRootStyle,
  isDemoText,
  readFooterSettings,
  readSocialLinks,
  readStoreContacts,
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
      message: '',
      label: '',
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

describe('footerRootStyle', () => {
  it('sets only what the merchant changed', () => {
    expect(footerRootStyle(readFooterSettings({}))).toBeUndefined();
    expect(
      footerRootStyle(
        readFooterSettings({ kamui_footer_accent: '#2563eb', kamui_footer_logo_size: 60 })
      )
    ).toEqual({ '--kamui-footer-accent': '#2563eb', '--kamui-footer-logo-size': '60px' });
  });
});

describe('isDemoText', () => {
  it("knows the demo store's texts from a real store's", () => {
    for (const text of ['', null, '<p> </p>', 'متجر رائد', 'ثيم رائد من سلة', 'Raed theme']) {
      expect(isDemoText(text)).toBe(true);
    }
    // "A leading store in ..." is a real description.
    expect(isDemoText('متجر رائد في حسابات الألعاب')).toBe(false);
    expect(isDemoText('<p>متجر كاموي</p>')).toBe(false);
  });
});

describe('readStoreContacts', () => {
  const contacts = { whatsapp: '+966500000000', mobile: '0500000000', phone: '+966500000000' };

  it("shows the store's WhatsApp number, and its mobile once, to call", () => {
    const { whatsapp, rows } = readStoreContacts(contacts, readFooterSettings({}));
    expect(whatsapp).toEqual({ url: 'https://wa.me/966500000000', display: '+966 50 000 0000' });
    expect(rows.map((row) => [row.kind, row.callOnly])).toEqual([['mobile', true]]);
  });

  it("prefers the Theme Editor's own number, with its message", () => {
    const { whatsapp, rows } = readStoreContacts(
      contacts,
      readFooterSettings({ kamui_whatsapp_number: '+966551112222', kamui_whatsapp_message: 'hi' })
    );
    expect(whatsapp).toEqual({
      url: 'https://wa.me/966551112222?text=hi',
      display: '+966 55 111 2222',
    });
    expect(rows.map((row) => row.callOnly)).toEqual([false]);
  });

  it('keeps full chat links and drops the demo contacts', () => {
    const { whatsapp, rows } = readStoreContacts(
      { whatsapp: 'https://wa.me/966501234567', phone: '8001111210', email: 'support@salla.sa' },
      readFooterSettings({})
    );
    expect(whatsapp).toEqual({
      url: 'https://wa.me/966501234567',
      display: '+966 50 123 4567',
    });
    expect(rows).toEqual([]);
  });
});

describe('readSocialLinks', () => {
  it("maps Salla's networks and skips what has no icon or no link", () => {
    expect(
      readSocialLinks(
        { twitter: 'https://x.com/a', whatsapp: '+966500000000', tiktok: '' } as never,
        readFooterSettings({})
      )
    ).toEqual([{ network: 'x', url: 'https://x.com/a' }]);
  });
});
