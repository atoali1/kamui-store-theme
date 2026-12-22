import type { CSSProperties } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { useSpecularLight } from '../../../hooks/useMotionSystem';
import { readBool, readChoice, readText, readUrl } from '../../../lib/theme/settingsValue';
import { KAMUI_CARD_ART, KAMUI_LINKS, type KamuiArt } from './kamuiAssets';
import { readImageSet, readRadius, readRatio, resolveThemedImage } from './kamuiBlockOptions';
import { KamuiThemedImage } from './KamuiThemedImage';

export const KAMUI_CATEGORY_PRESETS = [
  'android-gems',
  'iphone-gems',
  'ex-1-10',
  'ex-11-20',
  'ex-21-plus',
  'android-gems-ex',
  'iphone-gems-ex',
  'custom',
] as const;
export type KamuiCategoryPreset = (typeof KAMUI_CATEGORY_PRESETS)[number];

/** `wide`: 2:1, portrait on phones. `tall`: portrait, a compact tile on phones. */
export type KamuiCardFormat = 'wide' | 'tall';

export interface KamuiCategoryItem {
  preset?: KamuiCategoryPreset | unknown;
  image?: string;
  image_dark?: string;
  mobile_image?: string;
  mobile_image_dark?: string;
  url?: unknown;
  alt?: unknown;
  title?: unknown;
  enable_animation?: boolean;
  [key: string]: unknown;
}

export const KAMUI_CATEGORY_PRESET_META: Record<
  Exclude<KamuiCategoryPreset, 'custom'>,
  { art: KamuiArt; format: KamuiCardFormat; url: string; altKey: string }
> = {
  'android-gems': {
    art: KAMUI_CARD_ART.androidGems,
    format: 'wide',
    url: KAMUI_LINKS.gemsAndroid,
    altKey: 'kamui.cards.android_gems',
  },
  'iphone-gems': {
    art: KAMUI_CARD_ART.iphoneGems,
    format: 'wide',
    url: KAMUI_LINKS.gemsIphone,
    altKey: 'kamui.cards.iphone_gems',
  },
  'ex-1-10': {
    art: KAMUI_CARD_ART.ex1To10,
    format: 'tall',
    url: KAMUI_LINKS.ex1To10,
    altKey: 'kamui.cards.ex_1_10',
  },
  'ex-11-20': {
    art: KAMUI_CARD_ART.ex11To20,
    format: 'tall',
    url: KAMUI_LINKS.ex11To20,
    altKey: 'kamui.cards.ex_11_20',
  },
  'ex-21-plus': {
    art: KAMUI_CARD_ART.ex21Plus,
    format: 'tall',
    url: KAMUI_LINKS.ex21Plus,
    altKey: 'kamui.cards.ex_21_plus',
  },
  'android-gems-ex': {
    art: KAMUI_CARD_ART.androidGemsEx,
    format: 'wide',
    url: KAMUI_LINKS.gemsExAndroid,
    altKey: 'kamui.cards.android_gems_ex',
  },
  'iphone-gems-ex': {
    art: KAMUI_CARD_ART.iphoneGemsEx,
    format: 'wide',
    url: KAMUI_LINKS.gemsExIphone,
    altKey: 'kamui.cards.iphone_gems_ex',
  },
};

export interface KamuiCategoryBannerProps {
  data?: KamuiCategoryItem;
  /** Shape of a card without a preset (built-in cards have their own). */
  format?: KamuiCardFormat;
  /** Corner radius override (CSS length); empty = theme radius. */
  radius?: string;
}

/**
 * Clickable category card: the picture is the button. Its title and platform are part of
 * the built-in artwork, so no HTML text sits over it. Uploads replace the artwork per
 * colour scheme and per device; an empty one keeps the preset's picture.
 */
export function KamuiCategoryBanner({ data, format = 'tall', radius }: KamuiCategoryBannerProps) {
  const { t, locale } = useTranslation();
  const { isDark } = useKamuiTheme();
  const handleSpecular = useSpecularLight();
  const presetKey = readChoice(data?.preset, KAMUI_CATEGORY_PRESETS, 'custom');
  const preset = presetKey !== 'custom' ? KAMUI_CATEGORY_PRESET_META[presetKey] : undefined;

  const images = readImageSet(data, {
    light: 'image',
    dark: 'image_dark',
    mobileLight: 'mobile_image',
    mobileDark: 'mobile_image_dark',
  });
  const { desktop, mobile } = resolveThemedImage(images, isDark, preset?.art);
  if (!desktop) return null;

  const alt =
    readText(data?.alt, '', locale) ||
    readText(data?.title, '', locale) ||
    (preset ? t(preset.altKey) : '');
  const animated = readBool(data?.enable_animation, true);
  const corners: CSSProperties | undefined = radius ? { borderRadius: radius } : undefined;

  return (
    <div className="kamui-poster-card-wrap" data-reveal="card" onPointerMove={handleSpecular}>
      <Link
        to={readUrl(data?.url, preset?.url ?? KAMUI_LINKS.offers)}
        aria-label={alt || undefined}
        className={`kamui-poster-card kamui-poster-card--${preset?.format ?? format} kamui-specular${
          animated ? ' kamui-poster-card--animated' : ''
        }`}
        style={corners}
      >
        <KamuiThemedImage desktop={desktop} mobile={mobile} alt={alt} className="kamui-poster-card__img" />
      </Link>
    </div>
  );
}

export interface KamuiCategoryGridProps {
  columns: 1 | 2 | 3 | 4;
  items: KamuiCategoryItem[];
  ariaLabel: string;
  /** Inside a section stage: no container of its own, so the edges line up. */
  embedded?: boolean;
  /** Column override from 640px up. */
  columnsDesktop?: number;
  /** Column override below 640px. */
  columnsMobile?: number;
  /** Card aspect ratio overrides (e.g. `1 / 1`). */
  ratio?: string;
  ratioMobile?: string;
  radius?: string;
}

/** Category cards side by side: two for Gems, three for the EX tiers. */
export function KamuiCategoryGrid({
  columns,
  items,
  ariaLabel,
  embedded = false,
  columnsDesktop,
  columnsMobile,
  ratio,
  ratioMobile,
  radius,
}: KamuiCategoryGridProps) {
  const style: Record<string, string> = {};
  if (columnsDesktop) style['--kamui-cols-d'] = String(columnsDesktop);
  if (columnsMobile) style['--kamui-cols-m'] = String(columnsMobile);
  if (ratio) style['--kamui-card-ratio'] = ratio;
  if (ratioMobile) style['--kamui-card-ratio-m'] = ratioMobile;

  const grid = (
    <div
      className={`kamui-poster-grid kamui-poster-grid--cols-${columns}`}
      style={style as CSSProperties}
    >
      {items.map((item, idx) => (
        <KamuiCategoryBanner
          key={`${typeof item.preset === 'string' ? item.preset : 'card'}-${idx}`}
          data={item}
          format={(columnsDesktop ?? columns) <= 2 ? 'wide' : 'tall'}
          radius={radius}
        />
      ))}
    </div>
  );

  if (embedded) return grid;

  return (
    <section className="kamui-container" aria-label={ariaLabel}>
      {grid}
    </section>
  );
}

/** Home block `kamui-category-banner`: one standalone category card. */
export function KamuiCategoryBannerBlock({ data }: { data?: KamuiCategoryItem }) {
  const style: Record<string, string> = {};
  const ratio = readRatio(data?.card_ratio);
  const ratioMobile = readRatio(data?.card_ratio_mobile);
  if (ratio) style['--kamui-card-ratio'] = ratio;
  if (ratioMobile) style['--kamui-card-ratio-m'] = ratioMobile;
  return (
    <section className="kamui-container" style={style as CSSProperties}>
      <KamuiCategoryBanner data={data} format="wide" radius={readRadius(data?.radius)} />
    </section>
  );
}
