import type { CSSProperties } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { useMotionIntensity, useSpecularLight } from '../../../hooks/useMotionSystem';
import { readBool, readChoice, readText, readUrl } from '../../../lib/theme/settingsValue';
import { KAMUI_BANNERS } from './kamuiAssets';
import { readImageSet, readRadius, readRatio, resolveThemedImage } from './kamuiBlockOptions';
import { KamuiThemedImage } from './KamuiThemedImage';

export type KamuiCategoryPreset =
  | 'android-gems'
  | 'iphone-gems'
  | 'ex-1-10'
  | 'ex-11-20'
  | 'ex-21-plus'
  | 'android-gems-ex'
  | 'iphone-gems-ex'
  | 'custom';

export const KAMUI_CATEGORY_PRESETS = [
  'android-gems',
  'iphone-gems',
  'ex-1-10',
  'ex-11-20',
  'ex-21-plus',
  'android-gems-ex',
  'iphone-gems-ex',
  'custom',
] as const satisfies readonly KamuiCategoryPreset[];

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

export interface KamuiCategoryBannerProps {
  data?: KamuiCategoryItem;
  /** When used inside a side-by-side grid, omit the outer `<section>` container. */
  inline?: boolean;
  /** Card corner radius override (CSS length); empty = theme radius. */
  radius?: string;
  /** Card aspect ratio override (e.g. `1 / 1`); only for a standalone card. */
  ratio?: string;
}

export const KAMUI_CATEGORY_PRESET_META: Record<
  Exclude<KamuiCategoryPreset, 'custom'>,
  { image: string; url: string; altAr: string }
> = {
  'android-gems': {
    image: KAMUI_BANNERS.androidGems,
    url: '/products?os=android&minDiamonds=3000',
    altAr: 'حسابات جواهر أندرويد — Android Gems',
  },
  'iphone-gems': {
    image: KAMUI_BANNERS.iphoneGems,
    url: '/products?os=ios&minDiamonds=3000',
    altAr: 'حسابات جواهر آيفون — iPhone Gems',
  },
  'ex-1-10': {
    image: KAMUI_BANNERS.ex1To10,
    url: '/products?exTier=1-10',
    altAr: 'حسابات 1 إلى 10 إكستريم — 1-10 EX',
  },
  'ex-11-20': {
    image: KAMUI_BANNERS.ex11To20,
    url: '/products?exTier=11-20',
    altAr: 'حسابات 11 إلى 20 إكستريم — 11-20 EX',
  },
  'ex-21-plus': {
    image: KAMUI_BANNERS.ex21Plus,
    url: '/products?exTier=21+',
    altAr: 'حسابات +21 إكستريم — 21+ EX',
  },
  'android-gems-ex': {
    image: KAMUI_BANNERS.androidGemsEx,
    url: '/products?os=android&minDiamonds=2000&exTier=1-10',
    altAr: 'حسابات جواهر + إكستريم أندرويد — Android Gems + EX',
  },
  'iphone-gems-ex': {
    image: KAMUI_BANNERS.iphoneGemsEx,
    url: '/products?os=ios&minDiamonds=2000&exTier=1-10',
    altAr: 'حسابات جواهر + إكستريم آيفون — iPhone Gems + EX',
  },
};

/**
 * Pure image-first clickable category card (4:5 portrait by default).
 * All titles, EX counts, and platform emblems are integral parts of the artwork —
 * no HTML overlays; the image itself is the button. Merchants can replace the
 * artwork per colour scheme and per device; empty variants fall back to the
 * preset's built-in Kamui artwork.
 */
export function KamuiCategoryBanner({ data, inline = false, radius, ratio }: KamuiCategoryBannerProps) {
  const { locale } = useTranslation();
  const { isDark } = useKamuiTheme();
  const intensity = useMotionIntensity();
  const handleSpecular = useSpecularLight(intensity);
  const presetValue = readChoice(data?.preset, KAMUI_CATEGORY_PRESETS, 'custom');
  const presetKey = presetValue !== 'custom' ? presetValue : undefined;
  const preset = presetKey ? KAMUI_CATEGORY_PRESET_META[presetKey] : undefined;

  const images = readImageSet(data, {
    light: 'image',
    dark: 'image_dark',
    mobileLight: 'mobile_image',
    mobileDark: 'mobile_image_dark',
  });
  const { desktop, mobile } = resolveThemedImage(
    images,
    isDark,
    preset?.image || KAMUI_BANNERS.ex1To10
  );
  const url = readUrl(data?.url, preset?.url || '/products');
  const alt =
    readText(data?.alt, '', locale) ||
    readText(data?.title, '', locale) ||
    preset?.altAr ||
    'Kamui Store Category';
  const enableAnimation = readBool(data?.enable_animation, true);
  // Built-in portrait art (no upload): the cards-top layout crops it to its label band.
  const builtInArt =
    !!preset && (!images.light || images.light === preset.image) && !images.dark && !images.mobileLight && !images.mobileDark;
  const vtName = presetKey ? `kamui-cat-${presetKey}` : undefined;

  const cardStyle: Record<string, string> = {};
  if (radius) cardStyle.borderRadius = radius;
  if (ratio) cardStyle.aspectRatio = ratio;

  const card = (
    <div
      className="kamui-poster-card-wrap kamui-specular"
      onPointerMove={handleSpecular}
      data-reveal="card"
      style={
        {
          ...(vtName ? { viewTransitionName: vtName } : {}),
          ...(radius ? { borderRadius: radius } : {}),
        } as CSSProperties
      }
    >
      <Link
        to={url}
        aria-label={alt}
        className={`kamui-poster-card${enableAnimation ? ' kamui-poster-card--animated' : ''}${
          builtInArt ? ' kamui-poster-card--builtin' : ''
        }`}
        style={cardStyle as CSSProperties}
      >
        <KamuiThemedImage desktop={desktop} mobile={mobile} alt={alt} className="kamui-poster-card__img" />
      </Link>
    </div>
  );

  if (inline) return card;

  return <section className="kamui-container">{card}</section>;
}

export interface KamuiCategoryGridProps {
  columns: 1 | 2 | 3 | 4;
  items: KamuiCategoryItem[];
  ariaLabel: string;
  /** When embedded inside KamuiSectionStage, omit outer container so alignment stays exact. */
  embedded?: boolean;
  /** Desktop/tablet column override (≥ 640px). */
  columnsDesktop?: number;
  /** Phone column override (< 640px). */
  columnsMobile?: number;
  /** Card aspect ratio override (e.g. `1 / 1`). */
  ratio?: string;
  /** Card corner radius override. */
  radius?: string;
}

/**
 * Side-by-side category grid (2-up for Gems / Gems+EX, 3-up for EX tiers by default).
 * Combined width including gaps always equals 100% of the shared `.kamui-container`.
 */
export function KamuiCategoryGrid({
  columns,
  items,
  ariaLabel,
  embedded = false,
  columnsDesktop,
  columnsMobile,
  ratio,
  radius,
}: KamuiCategoryGridProps) {
  const style: Record<string, string> = {};
  if (columnsDesktop) style['--kamui-cols-d'] = String(columnsDesktop);
  if (columnsMobile) style['--kamui-cols-m'] = String(columnsMobile);
  if (ratio) style['--kamui-card-ratio'] = ratio;

  const grid = (
    <div
      className={`kamui-poster-grid kamui-poster-grid--cols-${columns}`}
      data-cols-d={columnsDesktop ? '' : undefined}
      data-cols-m={columnsMobile ? '' : undefined}
      data-ratio={ratio ? '' : undefined}
      style={style as CSSProperties}
    >
      {items.map((item, idx) => (
        <KamuiCategoryBanner
          key={`${typeof item.preset === 'string' ? item.preset : 'card'}-${idx}`}
          data={item}
          inline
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
  return (
    <KamuiCategoryBanner
      data={data}
      radius={readRadius(data?.radius)}
      ratio={readRatio(data?.card_ratio)}
    />
  );
}
