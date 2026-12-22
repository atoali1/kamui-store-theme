/**
 * Shared option maps for the Kamui homepage blocks' Theme Editor fields.
 * The dropdown values here must match the `options` in `twilight.json`.
 */
import type { CSSProperties } from 'react';
import { readChoice, readUrl } from '../../../lib/theme/settingsValue';
import type { KamuiArt } from './kamuiAssets';

/** Desktop aspect ratios (`default` = the block's own built-in ratio). */
export const DESKTOP_RATIOS = {
  default: '',
  '12-5': '1920 / 800',
  '21-9': '21 / 9',
  '3-1': '3 / 1',
  '16-9': '16 / 9',
  '2-1': '2 / 1',
  '4-1': '4 / 1',
  '1-1': '1 / 1',
  '4-5': '4 / 5',
  '3-4': '3 / 4',
  '3-2': '3 / 2',
} as const;
export type RatioKey = keyof typeof DESKTOP_RATIOS;
export const RATIO_KEYS = Object.keys(DESKTOP_RATIOS) as RatioKey[];

export const OBJECT_POSITIONS = {
  default: '',
  center: 'center',
  left: 'left center',
  right: 'right center',
  top: 'center top',
  bottom: 'center bottom',
} as const;
export type PositionKey = keyof typeof OBJECT_POSITIONS;
export const POSITION_KEYS = Object.keys(OBJECT_POSITIONS) as PositionKey[];

/** Corner radius overrides (`theme` = the global Kamui radius). */
export const RADII = { theme: '', none: '0px', small: '12px', large: '36px' } as const;
export type RadiusKey = keyof typeof RADII;
export const RADIUS_KEYS = Object.keys(RADII) as RadiusKey[];

/** Visible-item counts for carousels (`default` = the built-in responsive sizes). */
export const ITEM_COUNTS = ['default', '1', '1.2', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6'] as const;
export type ItemCount = (typeof ITEM_COUNTS)[number];

export const GAPS = { default: '', compact: '8px', normal: '16px', wide: '28px' } as const;
export type GapKey = keyof typeof GAPS;
export const GAP_KEYS = Object.keys(GAPS) as GapKey[];

export const OVERLAPS = ['none', 'small', 'default', 'large'] as const;
export type Overlap = (typeof OVERLAPS)[number];

export function readRatio(raw: unknown): string {
  return DESKTOP_RATIOS[readChoice(raw, RATIO_KEYS, 'default')];
}

export function readPosition(raw: unknown): string {
  return OBJECT_POSITIONS[readChoice(raw, POSITION_KEYS, 'default')];
}

export function readRadius(raw: unknown): string {
  return RADII[readChoice(raw, RADIUS_KEYS, 'theme')];
}

/** Carousel sizing → data attributes + CSS variables for `kamui-settings.scss`. */
export function carouselSizing(data: Record<string, unknown> | undefined): {
  attrs: Record<string, string>;
  style: CSSProperties;
  sized: boolean;
} {
  const attrs: Record<string, string> = {};
  const style: Record<string, string> = {};
  const count = (id: string) => readChoice(data?.[id], ITEM_COUNTS, 'default');
  const desktop = count('items_desktop');
  const tablet = count('items_tablet');
  const mobile = count('items_mobile');
  if (desktop !== 'default') {
    attrs['data-items-d'] = desktop;
    style['--kamui-items-d'] = desktop;
  }
  if (tablet !== 'default') {
    attrs['data-items-t'] = tablet;
    style['--kamui-items-t'] = tablet;
  }
  if (mobile !== 'default') {
    attrs['data-items-m'] = mobile;
    style['--kamui-items-m'] = mobile;
  }
  const gap = GAPS[readChoice(data?.gap, GAP_KEYS, 'default')];
  if (gap) {
    attrs['data-gap'] = '';
    style['--kamui-item-gap'] = gap;
  }
  const ratio = readRatio(data?.item_ratio);
  if (ratio) {
    attrs['data-ratio'] = '';
    style['--kamui-item-ratio'] = ratio;
  }
  return { attrs, style: style as CSSProperties, sized: Object.keys(attrs).length > 0 };
}

export interface ThemedImageSet {
  light: string;
  dark: string;
  mobileLight: string;
  mobileDark: string;
}

/** Reads the four image variants of a field group (`<prefix>`, `<prefix>_dark`, …). */
export function readImageSet(
  data: Record<string, unknown> | undefined,
  ids: { light: string; dark: string; mobileLight: string; mobileDark: string }
): ThemedImageSet {
  return {
    light: readUrl(data?.[ids.light]),
    dark: readUrl(data?.[ids.dark]),
    mobileLight: readUrl(data?.[ids.mobileLight]),
    mobileDark: readUrl(data?.[ids.mobileDark]),
  };
}

const NO_ART: KamuiArt = { desktop: '', mobile: '' };

/**
 * Resolves which image to show. Fallbacks, so an optional variant can be left empty:
 * - desktop dark  → desktop light → `fallback.desktop`
 * - mobile light  → desktop light → `fallback.mobile`
 * - mobile dark   → mobile light (keeps the mobile crop) → desktop dark → desktop light → `fallback.mobile`
 */
export function resolveThemedImage(
  set: ThemedImageSet,
  isDark: boolean,
  fallback: KamuiArt = NO_ART
): { desktop: string; mobile: string; usesDarkArt: boolean } {
  const desktopLight = set.light || fallback.desktop;
  const mobileLight = set.mobileLight || set.light || fallback.mobile;
  if (!isDark) return { desktop: desktopLight, mobile: mobileLight, usesDarkArt: false };
  // A "dark" upload that is the same file as a light one is light artwork.
  const lightFiles = [set.light, set.mobileLight].filter(Boolean);
  const isOwnDarkArt = (url: string) => !!url && !lightFiles.includes(url);
  return {
    desktop: set.dark || desktopLight,
    mobile: set.mobileDark || set.mobileLight || set.dark || mobileLight,
    usesDarkArt: isOwnDarkArt(set.dark) || isOwnDarkArt(set.mobileDark),
  };
}
