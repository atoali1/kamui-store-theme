/**
 * Footer & contact Theme Editor settings (`groups: ["footer"]` in `twilight.json`), and the
 * store's own contacts and social links read through them, for the footer and the account sheet.
 *
 * Every value falls back to the built-in Kamui footer. The colours and the logo size are only
 * reported when they differ from it, so a store with nothing configured keeps the design.
 * The styles are in `app/styles/06-kamui/footer.scss`.
 */
import type { StoreContacts, StoreSocial } from '@salla.sa/twilight-theme-engine/types';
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
/** The Theme Editor's networks, plus the ones only Salla's store settings have. */
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number] | 'facebook' | 'pinterest';
export interface SocialLink {
  network: SocialNetwork;
  url: string;
}

/** The Kamui footer's own values -- what every setting falls back to. */
export const KAMUI_FOOTER_DEFAULTS = {
  layout: 'columns' as FooterLayout,
  order: 'about-links-contact' as FooterOrder,
  socialSource: 'store' as SocialSource,
  logoSize: 46,
  logo: '/assets/kamui/icons/kamui-logo.webp',
  /** Light theme: the end of the light footer's gradient, and its text. */
  bgLight: '#f1f3f8',
  textLight: '#334155',
  /** Dark theme. */
  bgDark: '#141217',
  textDark: '#b8adb7',
  /** `--kamui-crimson` */
  accent: '#b91c1c',
  whatsappNumber: KAMUI_STORE_CONTACT.whatsappDisplay,
} as const;

/** Only the digits of a phone number (or chat link), without a leading `00`. */
const digits = (value: string): string => value.replace(/\D/g, '').replace(/^00/, '');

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
    const number = digits(value);
    if (!number) return '';
    base = `https://wa.me/${number}`;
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
  facebook: (h) => `https://www.facebook.com/${h}`,
  pinterest: (h) => `https://www.pinterest.com/${h}`,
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
    /** Text the chat opens with; empty for none. */
    message: string;
    /** Merchant text; empty keeps the theme's own label (`kamui.contact.whatsapp`). */
    label: string;
    /** The merchant typed a number of their own: it beats the one in the Salla settings. */
    custom: boolean;
  };
  supportEmail: string;
  supportHours: string;
  supportNote: string;
  socialSource: SocialSource;
  social: SocialLink[];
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
      message,
      label: readText(get('kamui_whatsapp_label'), '', locale),
      custom: !!numberRaw && digits(numberRaw) !== digits(d.whatsappNumber),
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

/** The merchant's colours and logo size as CSS variables for the footer root; undefined when all are the defaults. */
export function footerRootStyle(s: KamuiFooterSettings): Record<string, string> | undefined {
  const values = {
    'bg-light': s.colors.bgLight,
    'text-light': s.colors.textLight,
    'bg-dark': s.colors.bgDark,
    'text-dark': s.colors.textDark,
    accent: s.colors.accent,
    'logo-size': s.logoSize === null ? '' : `${s.logoSize}px`,
  };
  const set = Object.entries(values).filter(([, value]) => value);
  if (!set.length) return undefined;
  return Object.fromEntries(set.map(([name, value]) => [`--kamui-footer-${name}`, value]));
}

/**
 * Text a new or demo store still has from Salla: it names the Raed demo, not this store, so the
 * theme's own text takes its place. Also true for no text at all.
 */
export function isDemoText(html?: string | null): boolean {
  const text = (html ?? '').replace(/<[^>]*>/g, ' ').trim();
  return (
    !text ||
    /(?:ثيم|قالب) رائد(?![ء-ي])|^(?:متجر )?رائد$|raed (?:theme|store)|^raed$|demo store/i.test(text)
  );
}

/** Salla's own support number and address, the demo store's contacts. */
const DEMO_CONTACT = /8001111210|@salla\.sa$/i;

/** The same number, with or without its country code. */
const sameNumber = (a: string, b: string): boolean =>
  !!digits(a) && digits(a).slice(-9) === digits(b).slice(-9);

/** `+966560569948` reads as `+966 56 056 9948`; other numbers stay as the merchant typed them. */
function readablePhone(value: string): string {
  const saudi = /^966(5\d)(\d{3})(\d{4})$/.exec(digits(value));
  if (saudi) return `+966 ${saudi.slice(1).join(' ')}`;
  // A chat link (`https://wa.me/123`): its number, or nothing for a link without one.
  if (/^https?:/i.test(value)) return /^\d{8,15}$/.test(digits(value)) ? `+${digits(value)}` : '';
  return value;
}

export interface StoreContactRow {
  kind: 'mobile' | 'phone' | 'email' | 'telegram' | 'support';
  href: string;
  value: string;
  /** The WhatsApp card already shows this number, so the row says "Call us" instead of repeating it. */
  callOnly: boolean;
}

/**
 * How customers reach the store: the WhatsApp card's number (the Theme Editor's own, else the one
 * in the Salla settings, else Kamui's) and a row for every other channel the store has set.
 */
export function readStoreContacts(
  contacts: StoreContacts | null | undefined,
  s: KamuiFooterSettings
): { whatsapp: { url: string; display: string }; rows: StoreContactRow[] } {
  const own = (key: keyof StoreContacts) => {
    const value = contacts?.[key]?.trim() ?? '';
    return DEMO_CONTACT.test(value) ? '' : value;
  };

  const stored = s.whatsapp.custom ? '' : own('whatsapp');
  const storedUrl = whatsappUrl(stored, s.whatsapp.message);
  const whatsapp = storedUrl
    ? { url: storedUrl, display: readablePhone(stored) }
    : { url: s.whatsapp.url, display: readablePhone(s.whatsapp.display) };

  const rows: StoreContactRow[] = [];
  const add = (kind: StoreContactRow['kind'], href: string, value: string, callOnly = false) =>
    rows.push({ kind, href, value, callOnly });

  const mobile = own('mobile');
  const phone = own('phone');
  for (const [kind, number] of [['mobile', mobile], ['phone', phone]] as const) {
    if (!number || (kind === 'phone' && sameNumber(number, mobile))) continue;
    add(kind, `tel:${number}`, readablePhone(number), sameNumber(number, whatsapp.display));
  }
  const email = own('email');
  if (email) add('email', `mailto:${email}`, email);
  const telegram = socialUrl('telegram', own('telegram'));
  if (telegram) add('telegram', telegram, telegram.replace(/^https?:\/\/t\.me\//i, '@'));
  if (s.supportEmail && s.supportEmail !== email) {
    add('support', `mailto:${s.supportEmail}`, s.supportEmail);
  }
  return { whatsapp, rows };
}

/** Salla's keys for the networks this theme has an icon for. WhatsApp is not one: it has its own card. */
const STORE_NETWORKS: Partial<Record<keyof StoreSocial, SocialNetwork>> = {
  instagram: 'instagram',
  tiktok: 'tiktok',
  snapchat: 'snapchat',
  twitter: 'x',
  youtube: 'youtube',
  facebook: 'facebook',
  pinterest: 'pinterest',
};

/** The links the merchant chose to show (`kamui_social_source`): the store's, their own, or both without repeats. */
export function readSocialLinks(
  social: StoreSocial | null | undefined,
  s: KamuiFooterSettings
): SocialLink[] {
  const stored = Object.entries(s.socialSource === 'custom' ? {} : (social ?? {})).flatMap(
    ([key, value]) => {
      const network = STORE_NETWORKS[key as keyof StoreSocial];
      const url = network ? socialUrl(network, value) : '';
      return network && url ? [{ network, url }] : [];
    }
  );
  const links = [...stored, ...(s.socialSource === 'store' ? [] : s.social)];
  return links.filter((link, i) => links.findIndex((other) => other.url === link.url) === i);
}
