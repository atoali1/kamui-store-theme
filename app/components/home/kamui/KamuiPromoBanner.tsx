import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { readBool, readChoice, readText, readUrl } from '../../../lib/theme/settingsValue';
import {
  readImageSet,
  readPosition,
  readRadius,
  readRatio,
  resolveThemedImage,
} from './kamuiBlockOptions';
import { KamuiThemedImage } from './KamuiThemedImage';

const PROMO_OVERLAPS = ['none', 'small', 'medium', 'large'] as const;
const PROMO_FITS = ['cover', 'contain'] as const;

/**
 * Home block `kamui-promo-banner`: one promotional image with separate desktop /
 * mobile and light / dark uploads. Nothing renders until an image is uploaded.
 */
export function KamuiPromoBanner({ data }: { data?: Record<string, unknown> }) {
  const { locale } = useTranslation();
  const { isDark } = useKamuiTheme();
  const set = readImageSet(data, {
    light: 'image',
    dark: 'image_dark',
    mobileLight: 'mobile_image',
    mobileDark: 'mobile_image_dark',
  });
  const { desktop, mobile } = resolveThemedImage(set, isDark);
  if (!desktop) return null;

  const href = readUrl(data?.url);
  const alt = readText(data?.alt, '', locale);
  const ratio = readRatio(data?.desktop_ratio);
  const mobileRatio = readRatio(data?.mobile_ratio);
  const radius = readRadius(data?.radius);
  const position = readPosition(data?.image_position);
  const fit = readChoice(data?.image_fit, PROMO_FITS, 'cover');
  const overlap = readChoice(data?.overlap_top, PROMO_OVERLAPS, 'none');
  const fullWidth = readBool(data?.full_width, false);
  const animated = readBool(data?.enable_animation, true);

  const style: Record<string, string> = {};
  if (ratio) style['--kamui-promo-ratio'] = ratio;
  if (mobileRatio) style['--kamui-promo-mobile-ratio'] = mobileRatio;
  if (position) style['--kamui-promo-position'] = position;
  if (fit !== 'cover') style['--kamui-promo-fit'] = fit;

  const className = [
    'kamui-promo',
    fullWidth ? 'kamui-promo--full' : 'kamui-container',
    overlap !== 'none' && `kamui-promo--overlap-${overlap}`,
    readBool(data?.shadow, true) && 'kamui-promo--shadow',
    animated && 'kamui-promo--animated',
  ]
    .filter(Boolean)
    .join(' ');

  const frameStyle: CSSProperties | undefined = radius ? { borderRadius: radius } : undefined;
  const image = (
    <KamuiThemedImage
      desktop={desktop}
      mobile={mobile}
      alt={alt}
      className="kamui-promo__img"
      draggable={false}
    />
  );
  const frame: ReactNode = href ? (
    <Link to={href} className="kamui-promo__frame" style={frameStyle} aria-label={alt || undefined}>
      {image}
    </Link>
  ) : (
    <div className="kamui-promo__frame" style={frameStyle}>
      {image}
    </div>
  );

  return (
    <section
      id={readText(data?.anchor_id, '') || undefined}
      className={className}
      data-ratio={ratio ? '' : undefined}
      data-mobile-ratio={mobileRatio ? '' : undefined}
      data-reveal={animated ? 'rail' : undefined}
      style={style as CSSProperties}
      aria-label={alt || undefined}
    >
      {frame}
    </section>
  );
}
