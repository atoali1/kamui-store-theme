import type { CSSProperties } from 'react';
import {
  readBool,
  readChoice,
  readColor,
  readNumber,
  readText,
  readUrl,
} from '../../lib/theme/settingsValue';
import { KAMUI_ICONS, KAMUI_STORE_CONTACT } from '../home/kamui/kamuiAssets';

/**
 * Theme Editor settings for the Kamui header, announcement bar and nav drawer
 * (declared in `twilight.json`, group "header").
 *
 * Every reader falls back to the built-in Kamui value, and the CSS hooks
 * (`data-*` attributes + custom properties, see
 * `styles/04-components/kamui-settings-header.scss`) are only emitted when a
 * setting actually differs from that value — so an unset (or default) setting
 * leaves the original design pixel-for-pixel.
 */

export const KAMUI_HEADER_DEFAULTS = {
  logoSizeDesktop: 38,
  logoSizeMobile: 30,
  bgLight: '#ffffff',
  bgDark: '#1e1b22',
  announcementBg: '#b91c1c',
  announcementText: '#ffffff',
  drawerWidth: 400,
  brandName: 'KAMUI',
  brandAccent: 'STORE',
  // Arabic texts saved with the theme by default. They count as "not filled in", so an
  // English page shows the English text of the locale files instead.
  brandSubtitle: 'كاموي ستور',
  announcement: 'لمزيد من طرق الدفع، تواصل معنا عبر واتساب',
} as const;

export type KamuiLogoSource = 'kamui' | 'store' | 'custom';
export type KamuiHeaderTransparency = 'glass' | 'solid' | 'transparent';
export type KamuiDrawerStyle = 'glass' | 'translucent' | 'solid';

const get = (settings: unknown, id: string): unknown =>
  settings && typeof settings === 'object' ? (settings as Record<string, unknown>)[id] : undefined;

/** A colour picker value, or `''` when unset, invalid or equal to the built-in default. */
export function customColor(raw: unknown, builtIn: string): string {
  const value = readColor(raw);
  return value && value.toLowerCase() !== builtIn.toLowerCase() ? value : '';
}

/**
 * A text field that the merchant may deliberately clear: missing → fallback,
 * a saved string (even empty) → that string.
 */
export function clearableText(raw: unknown, fallback: string, locale?: string): string {
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const lang = locale === 'en' ? 'en' : 'ar';
    const picked = rec[lang] ?? rec[lang === 'en' ? 'ar' : 'en'];
    return typeof picked === 'string' ? picked.trim() : fallback;
  }
  return fallback;
}

export interface KamuiBrand {
  /** Light-mode (or only) logo. */
  logo: string;
  /** Uploaded/store logos keep their own proportions (height-based, `object-fit: contain`). */
  logoFit: boolean;
  /** Optional dark-mode logo (always proportional). */
  logoDark: string;
  textVisible: boolean;
  name: string;
  accent: string;
  subtitle: string;
}

/** `subtitle` is the locale text shown while the merchant has not written one of their own. */
export function readKamuiBrand(
  settings: unknown,
  storeLogo?: unknown,
  subtitle: string = KAMUI_HEADER_DEFAULTS.brandSubtitle
): KamuiBrand {
  const source = readChoice<KamuiLogoSource>(
    get(settings, 'kamui_logo_source'),
    ['kamui', 'store', 'custom'],
    'kamui'
  );
  const custom = readUrl(get(settings, 'kamui_logo_image'));
  const store = typeof storeLogo === 'string' ? storeLogo.trim() : '';

  const ownSubtitle = clearableText(get(settings, 'kamui_brand_subtitle'), subtitle);

  let logo: string = KAMUI_ICONS.logo;
  if (source === 'store' && store) logo = store;
  if (source === 'custom' && custom) logo = custom;

  return {
    logo,
    logoFit: logo !== KAMUI_ICONS.logo,
    logoDark: readUrl(get(settings, 'kamui_logo_image_dark')),
    textVisible: readBool(get(settings, 'kamui_brand_text_visible'), true),
    name: clearableText(get(settings, 'kamui_brand_name'), KAMUI_HEADER_DEFAULTS.brandName),
    accent: clearableText(get(settings, 'kamui_brand_accent'), KAMUI_HEADER_DEFAULTS.brandAccent),
    subtitle: ownSubtitle === KAMUI_HEADER_DEFAULTS.brandSubtitle ? subtitle : ownSubtitle,
  };
}

export interface KamuiHeaderSettings {
  sticky: boolean;
  hideOnScroll: boolean;
  showSearch: boolean;
  showAccount: boolean;
  showCart: boolean;
  showThemeToggle: boolean;
  showMenuLabel: boolean;
  /** `data-*` attributes for the `<header>` element. */
  attrs: Record<string, string>;
  /** Custom properties for the `<header>` element. */
  style: CSSProperties;
}

export function readKamuiHeaderSettings(
  settings: unknown,
  brand: KamuiBrand
): KamuiHeaderSettings {
  const d = KAMUI_HEADER_DEFAULTS;
  const attrs: Record<string, string> = {};
  const style: Record<string, string> = {};

  // Surface: colours + transparency mode.
  const bgLight = customColor(get(settings, 'kamui_header_bg_light'), d.bgLight);
  const bgDark = customColor(get(settings, 'kamui_header_bg_dark'), d.bgDark);
  const transparency = readChoice<KamuiHeaderTransparency>(
    get(settings, 'kamui_header_transparency'),
    ['glass', 'solid', 'transparent'],
    'glass'
  );
  if (bgLight || bgDark || transparency !== 'glass') {
    attrs['data-kh-bg'] = transparency;
    style['--kh-bg-light'] = bgLight || d.bgLight;
    style['--kh-bg-dark'] = bgDark || d.bgDark;
  }
  if (!readBool(get(settings, 'kamui_header_blur'), true)) attrs['data-kh-blur'] = 'off';
  if (!readBool(get(settings, 'kamui_header_border'), true)) attrs['data-kh-border'] = 'off';

  // Logo size (also needed whenever a proportional logo is shown).
  const sizeD = Math.round(
    readNumber(get(settings, 'kamui_logo_size_desktop'), d.logoSizeDesktop, 24, 80)
  );
  const sizeM = Math.round(
    readNumber(get(settings, 'kamui_logo_size_mobile'), d.logoSizeMobile, 20, 56)
  );
  if (
    sizeD !== d.logoSizeDesktop ||
    sizeM !== d.logoSizeMobile ||
    brand.logoFit ||
    !!brand.logoDark
  ) {
    attrs['data-kh-logo-size'] = '';
    style['--kh-logo-d'] = `${sizeD}px`;
    style['--kh-logo-m'] = `${sizeM}px`;
  }

  const hideOnScroll = readBool(get(settings, 'kamui_header_hide_on_scroll'), false);
  if (hideOnScroll) attrs['data-kh-hide-on-scroll'] = '';

  return {
    sticky: readBool(get(settings, 'header_is_sticky'), true),
    hideOnScroll,
    showSearch: readBool(get(settings, 'kamui_header_show_search'), true),
    showAccount: readBool(get(settings, 'kamui_header_show_account'), true),
    showCart: readBool(get(settings, 'kamui_header_show_cart'), true),
    showThemeToggle: readBool(get(settings, 'kamui_header_show_theme_toggle'), true),
    showMenuLabel: readBool(get(settings, 'kamui_header_show_menu_label'), true),
    attrs,
    style: style as CSSProperties,
  };
}

export interface KamuiAnnouncementSettings {
  enabled: boolean;
  text: string;
  url: string;
  dismissible: boolean;
  attrs: Record<string, string>;
  style: CSSProperties;
}

/** `text` is the locale text shown while the merchant has not written one of their own. */
export function readKamuiAnnouncementSettings(
  settings: unknown,
  text: string = KAMUI_HEADER_DEFAULTS.announcement,
  locale?: string
): KamuiAnnouncementSettings {
  const d = KAMUI_HEADER_DEFAULTS;
  const ownText = readText(get(settings, 'announcement_text'), text, locale);
  const attrs: Record<string, string> = {};
  const style: Record<string, string> = {};
  const bg = customColor(get(settings, 'announcement_bg_color'), d.announcementBg);
  const color = customColor(get(settings, 'announcement_text_color'), d.announcementText);
  if (bg) {
    attrs['data-ka-bg'] = '';
    style['--ka-bg'] = bg;
  }
  if (color) {
    attrs['data-ka-text'] = '';
    style['--ka-text'] = color;
  }
  if (!readBool(get(settings, 'announcement_mobile_visible'), true)) attrs['data-ka-mobile'] = 'off';
  return {
    enabled: readBool(get(settings, 'announcement_enabled'), true),
    text: ownText === d.announcement ? text : ownText,
    url: readUrl(get(settings, 'announcement_url'), KAMUI_STORE_CONTACT.whatsappUrl),
    dismissible: readBool(get(settings, 'announcement_dismissible'), true),
    attrs,
    style: style as CSSProperties,
  };
}

export interface KamuiDrawerSettings {
  showIcons: boolean;
  showThemeSwitch: boolean;
  showAccountLinks: boolean;
  showSupport: boolean;
  attrs: Record<string, string>;
  style: CSSProperties;
}

export function readKamuiDrawerSettings(settings: unknown): KamuiDrawerSettings {
  const attrs: Record<string, string> = {};
  const style: Record<string, string> = {};
  const drawerStyle = readChoice<KamuiDrawerStyle>(
    get(settings, 'kamui_drawer_style'),
    ['glass', 'translucent', 'solid'],
    'glass'
  );
  if (drawerStyle !== 'glass') attrs['data-kd-style'] = drawerStyle;
  const width = Math.round(
    readNumber(get(settings, 'kamui_drawer_width'), KAMUI_HEADER_DEFAULTS.drawerWidth, 300, 560)
  );
  if (width !== KAMUI_HEADER_DEFAULTS.drawerWidth) {
    attrs['data-kd-width'] = '';
    style['--kd-width'] = `${width}px`;
  }
  return {
    showIcons: readBool(get(settings, 'kamui_drawer_show_category_icons'), true),
    showThemeSwitch: readBool(get(settings, 'kamui_drawer_show_theme_switch'), true),
    showAccountLinks: readBool(get(settings, 'kamui_drawer_show_account_links'), true),
    showSupport: readBool(get(settings, 'kamui_drawer_show_support'), true),
    attrs,
    style: style as CSSProperties,
  };
}
