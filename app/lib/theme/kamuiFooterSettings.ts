/**
 * Footer & contact Theme Editor settings (`groups: ["footer"]` in `twilight.json`).
 *
 * Every value falls back to the built-in Kamui footer, and the visual overrides
 * (colours, logo size) are only reported when they DIFFER from that default, so
 * a store with nothing configured renders the original footer unchanged.
 *
 * The matching CSS lives in `app/styles/04-components/kamui-settings-footer.scss`.
 */
import { KAMUI_STORE_CONTACT } from '../../components/home/kamui/kamuiAssets';
import {
  getSetting,
  readBool,
  readChoice,
  readColor,
  readNumber,
  readText,
  scalarValue,
  type SettingsRecord,
} from './settingsValue';

export const FOOTER_LAYOUTS = ['columns', 'centered'] as const;
export type FooterLayout = (typeof FOOTER_LAYOUTS)[number];

/** The three ordered column groups of the columns layout. */
export type FooterSection = 'about' | 'links' | 'contact';

export const FOOTER_ORDERS = [
  'about-links-contact',
  'about-contact-links',
  'links-about-contact',
  'links-contact-about',
  'contact-about-links',
  'contact-links-about',
] as const;
export type FooterOrder = (typeof FOOTER_ORDERS)[number];

export const SOCIAL_SOURCES = ['store', 'custom', 'both'] as const;
export type SocialSource = (typeof SOCIAL_SOURCES)[number];

export const SOCIAL_NETWORKS = [
  'instagram',
  'tiktok',
  'x',
  'snapchat',
  'youtube',
  'discord',
  'telegram',
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

/** The Kamui footer's own values -- what every setting falls back to. */
export const KAMUI_FOOTER_DEFAULTS = {
  layout: 'columns' as FooterLayout,
  order: 'about-links-contact' as FooterOrder,
  socialSource: 'store' as SocialSource,
  /** `.kamui-brand__logo--lg` */
  logoSize: 46,
  logo: '/assets/kamui/icons/kamui-logo.webp',
  /** Light theme: the end colour of the desktop footer's light gradient (`kamui.scss`). */
  bgLight: '#f1f3f8',
  /** Light theme: the footer's description / link colour (`kamui.scss`). */
  textLight: '#334155',
  /** Dark theme: the Obsidian footer (`kamui-dark.scss`). */
  bgDark: '#141217',
  /** Dark theme: `--kamui-dark-text-muted`. */
  textDark: '#b8adb7',
  /** `--kamui-crimson` */
  accent: '#b91c1c',
  whatsappNumber: KAMUI_STORE_CONTACT.whatsappDisplay,
  whatsappLabel: 'واتساب خدمة العملاء',
  description: KAMUI_STORE_CONTACT.descriptionAr,
} as const;

/**
 * A `wa.me` link for a WhatsApp number typed in any form (`+966 56 …`,
 * `00966…`, digits), or a full `https://` link kept as is. `message`
 * pre-fills the chat. Empty when there is no number.
 */
export function whatsappUrl(number: string, message = ''): string {
  const value = number.trim();
  let base = '';
  if (/^https?:\/\//i.test(value)) {
    base = value;
  } else {
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (!digits) return '';
    base = `https://wa.me/${digits}`;
  }
  const text = message.trim();
  if (!text) return base;
  return `${base}${base.includes('?') ? '&' : '?'}text=${encodeURIComponent(text)}`;
}

const HANDLE_URLS: Record<SocialNetwork, (handle: string) => string> = {
  instagram: (h) => `https://www.instagram.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  x: (h) => `https://x.com/${h}`,
  snapchat: (h) => `https://www.snapchat.com/add/${h}`,
  youtube: (h) => `https://www.youtube.com/@${h}`,
  discord: (h) => `https://discord.gg/${h}`,
  telegram: (h) => `https://t.me/${h}`,
};

/**
 * A social profile link: a full `http(s)` URL, a bare domain URL
 * (`instagram.com/kamui` gets `https://`), or a handle (`@kamui`, `kamui`)
 * turned into the network's profile URL. Any other scheme is rejected.
 */
export function socialUrl(network: SocialNetwork, raw: unknown): string {
  const value = scalarValue(raw);
  if (!value || /\s/.test(value)) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return '';
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/i.test(value)) return `https://${value}`;
  const handle = value.replace(/^@/, '');
  return /^[\w.-]+$/.test(handle) ? HANDLE_URLS[network](handle) : '';
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An image picker value: an absolute / protocol-relative URL or a site path. */
function readImage(raw: unknown): string {
  const value = scalarValue(raw);
  if (/^(?:https?:)?\/\//i.test(value) || value.startsWith('/')) return value;
  return '';
}

/** A colour only when the merchant picked one that differs from the Kamui default. */
function readCustomColor(raw: unknown, fallback: string): string {
  const value = readColor(raw, '');
  return value && value.toLowerCase() !== fallback.toLowerCase() ? value : '';
}

export interface KamuiFooterSettings {
  layout: FooterLayout;
  /** Salla's own `footer_is_dark` switch. */
  isDark: boolean;
  /** Merchant text; empty keeps the store description / Kamui description. */
  description: string;
  /** Light / dark logo images; empty keeps the Kamui logo. `logoDark` falls back to `logo`. */
  logo: string;
  logoDark: string;
  /** Only set when it differs from the default 46 px. */
  logoSize: number | null;
  whatsapp: {
    display: string;
    url: string;
    label: string;
    /** The merchant changed the number or message from the Kamui default. */
    custom: boolean;
  };
  supportEmail: string;
  supportHours: string;
  supportNote: string;
  socialSource: SocialSource;
  social: { network: SocialNetwork; url: string }[];
  /** Only the colours that differ from the defaults (empty string = keep the design). */
  colors: { bgLight: string; textLight: string; bgDark: string; textDark: string; accent: string };
  show: {
    about: boolean;
    links: boolean;
    contact: boolean;
    social: boolean;
    payments: boolean;
    apps: boolean;
  };
  order: FooterSection[];
}

/** Every footer setting, resolved against the Kamui defaults. */
export function readFooterSettings(
  settings: SettingsRecord,
  locale?: string
): KamuiFooterSettings {
  const get = (id: string) => getSetting(settings, id);
  const d = KAMUI_FOOTER_DEFAULTS;

  const numberRaw = readText(get('kamui_whatsapp_number'), '');
  const message = readText(get('kamui_whatsapp_message'), '', locale);
  const display = numberRaw || d.whatsappNumber;
  const url = whatsappUrl(display, message) || whatsappUrl(d.whatsappNumber, message);
  const customNumber =
    !!numberRaw && numberRaw.replace(/\D/g, '') !== d.whatsappNumber.replace(/\D/g, '');

  const size = readNumber(get('kamui_footer_logo_size'), d.logoSize, 20, 200);
  const logo = readImage(get('kamui_footer_logo'));
  const email = readText(get('kamui_support_email'), '');

  return {
    layout: readChoice(get('footer_layout'), FOOTER_LAYOUTS, d.layout),
    isDark: readBool(get('footer_is_dark'), false),
    description: readText(get('kamui_footer_description'), '', locale),
    logo,
    logoDark: readImage(get('kamui_footer_logo_dark')) || logo,
    logoSize: size !== d.logoSize ? Math.round(size) : null,
    whatsapp: {
      display,
      url,
      label: readText(get('kamui_whatsapp_label'), d.whatsappLabel, locale),
      custom: customNumber || !!message,
    },
    supportEmail: EMAIL.test(email) ? email : '',
    supportHours: readText(get('kamui_support_hours'), '', locale),
    supportNote: readText(get('kamui_support_note'), '', locale),
    socialSource: readChoice(get('kamui_social_source'), SOCIAL_SOURCES, d.socialSource),
    social: SOCIAL_NETWORKS.map((network) => ({
      network,
      url: socialUrl(network, get(`kamui_social_${network}`)),
    })).filter((link) => !!link.url),
    colors: {
      bgLight: readCustomColor(get('kamui_footer_bg_light'), d.bgLight),
      textLight: readCustomColor(get('kamui_footer_text_light'), d.textLight),
      bgDark: readCustomColor(get('kamui_footer_bg_dark'), d.bgDark),
      textDark: readCustomColor(get('kamui_footer_text_dark'), d.textDark),
      accent: readCustomColor(get('kamui_footer_accent'), d.accent),
    },
    show: {
      about: readBool(get('kamui_footer_show_about'), true),
      links: readBool(get('kamui_footer_show_links'), true),
      contact: readBool(get('kamui_footer_show_contact'), true),
      social: readBool(get('kamui_footer_show_social'), true),
      payments: readBool(get('kamui_footer_show_payments'), true),
      apps: readBool(get('kamui_footer_show_apps'), true),
    },
    order: readChoice(get('kamui_footer_order'), FOOTER_ORDERS, d.order).split(
      '-'
    ) as FooterSection[],
  };
}

/** CSS custom properties + `data-*` flags for the footer root (only for overridden values). */
export function footerRootAttributes(s: KamuiFooterSettings): {
  style: Record<string, string>;
  data: Record<string, string>;
} {
  const style: Record<string, string> = {};
  const data: Record<string, string> = {};
  const set = (name: string, value: string) => {
    if (!value) return;
    style[`--kamui-footer-${name}`] = value;
    data[`data-kamui-footer-${name}`] = '';
  };
  set('bg-light', s.colors.bgLight);
  set('text-light', s.colors.textLight);
  set('bg-dark', s.colors.bgDark);
  set('text-dark', s.colors.textDark);
  set('accent', s.colors.accent);
  if (s.logoSize !== null) set('logo-size', `${s.logoSize}px`);
  return { style, data };
}
