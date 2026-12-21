import type { CSSProperties, RefObject } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { useMagnetic, useMotionIntensity } from '../../../hooks/useMotionSystem';
import { readBool, readChoice, readText, readUrl } from '../../../lib/theme/settingsValue';
import { KAMUI_BANNERS } from './kamuiAssets';
import { readImageSet, readPosition, readRadius, readRatio, resolveThemedImage } from './kamuiBlockOptions';
import { KamuiThemedImage } from './KamuiThemedImage';

export interface KamuiHeroBannerProps {
  data?: Record<string, unknown> & {
    image?: string;
    image_dark?: string;
    mobile_image?: string;
    mobile_image_dark?: string;
    priority?: boolean;
  };
}

const CONTENT_POSITIONS = ['start', 'center', 'end'] as const;
const TEXT_MODES = ['auto', 'dark', 'light'] as const;

/**
 * Kamui Store full-width panoramic main hero banner (home block `kamui-hero-banner`).
 *
 * The artwork is shown exactly as uploaded: no scrim, gradient, mask or colour
 * filter sits over it in either colour scheme. Four image variants (desktop /
 * mobile × light / dark) fall back to one another, then to the built-in Kamui
 * artwork. Keeps the scroll parallax, hover zoom and the magnetic
 * charcoal-to-crimson "تصفح الحسابات" CTA.
 */
export function KamuiHeroBanner({ data }: KamuiHeroBannerProps) {
  const { t, locale } = useTranslation();
  const { isDark } = useKamuiTheme();
  const intensity = useMotionIntensity();
  const magneticRef = useMagnetic(intensity, 0.24) as RefObject<HTMLDivElement>;
  const isEn = locale === 'en';
  const text = (id: string, fallback: string) => readText(data?.[id], fallback, locale);

  const images = readImageSet(data, {
    light: 'image',
    dark: 'image_dark',
    mobileLight: 'mobile_image',
    mobileDark: 'mobile_image_dark',
  });
  const { desktop, mobile, usesDarkArt } = resolveThemedImage(images, isDark, KAMUI_BANNERS.hero);

  const kickerText = text('badge', isEn ? 'KAMUI STORE • BOUNTY RUSH' : 'كاموي ستور • باونتي راش');
  const headingLine1 = text('title', isEn ? 'Bounty Rush Accounts' : 'حسابات باونتي راش');
  const headingLine2 = text('title_accent', isEn ? 'On a Legendary Level' : 'بمستوى أسطوري');
  const subtitleText = text(
    'subtitle',
    isEn
      ? 'Rainbow Diamonds, Extreme Characters & Custom Accounts for Android & iOS'
      : 'حسابات جواهر وإكستريم وحسابات مخصصة للأندرويد والآيفون'
  );
  const ctaLabel = text('cta_label', t('kamui.hero.cta', isEn ? 'Explore Accounts' : 'تصفح الحسابات'));
  const url = readUrl(data?.cta_url, '/products');
  const altText = text(
    'image_alt',
    t('kamui.hero.title', isEn ? 'Kamui Store — Legendary OPBR Accounts' : 'كاموي ستور — حسابات باونتي راش بمستوى أسطوري')
  );

  const showContent = readBool(data?.show_content, true);
  const showCta = readBool(data?.show_cta, true);
  const enableAnimation = readBool(data?.enable_animation, true);
  const priority = data?.priority === true || readBool(data?.eager_load, true);
  const contentPosition = readChoice(data?.content_position, CONTENT_POSITIONS, 'start');
  const textMode = readChoice(data?.text_color, TEXT_MODES, 'auto');
  const lightText = textMode === 'light' || (textMode === 'auto' && isDark && usesDarkArt);

  const ratio = readRatio(data?.desktop_ratio);
  const mobileRatio = readRatio(data?.mobile_ratio);
  const position = readPosition(data?.image_position);
  const mobilePosition = readPosition(data?.mobile_image_position);
  const radius = readRadius(data?.radius);

  const heroStyle: Record<string, string> = {};
  if (ratio) heroStyle['--kamui-hero-ratio'] = ratio;
  if (mobileRatio) heroStyle['--kamui-hero-mobile-ratio'] = mobileRatio;
  if (radius) heroStyle.borderRadius = radius;
  const artStyle: Record<string, string> = {};
  if (position) artStyle['--kamui-hero-position'] = position;
  if (mobilePosition) artStyle['--kamui-hero-mobile-position'] = mobilePosition;

  const heroClass = [
    'kamui-hero',
    enableAnimation && 'kamui-hero--animated',
    lightText && 'kamui-hero--text-light',
    contentPosition !== 'start' && `kamui-hero--content-${contentPosition}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className="kamui-container kamui-hero-wrap" aria-label={altText}>
      <div
        className={heroClass}
        data-reveal="hero"
        data-ratio={ratio ? '' : undefined}
        data-mobile-ratio={mobileRatio ? '' : undefined}
        style={heroStyle as CSSProperties}
      >
        <div className="kamui-hero__parallax" data-parallax={enableAnimation ? '-18' : undefined}>
          <KamuiThemedImage
            desktop={desktop}
            mobile={mobile}
            alt={altText}
            className="kamui-hero__art"
            width={1920}
            height={800}
            priority={priority}
            style={artStyle as CSSProperties}
            imgProps={{
              'data-position': position ? '' : undefined,
              'data-mobile-position': mobilePosition ? '' : undefined,
            }}
          />
        </div>

        {showContent && (
          <div className="kamui-hero__content">
            {kickerText && (
              <span className="kamui-hero__kicker">
                <span className="kamui-hero__kicker-dot" aria-hidden="true" />
                {kickerText}
              </span>
            )}
            {(headingLine1 || headingLine2) && (
              <h2 className="kamui-hero__title">
                {headingLine1 && <span>{headingLine1}</span>}
                {headingLine2 && <span className="kamui-hero__title-accent">{headingLine2}</span>}
              </h2>
            )}
            {subtitleText && <p className="kamui-hero__subtitle">{subtitleText}</p>}

            {showCta && ctaLabel && (
              <div ref={magneticRef} className="kamui-hero__cta-anchor kamui-magnetic">
                <Link to={url} className="kamui-hero__cta">
                  <span>{ctaLabel}</span>
                  <svg
                    className="kamui-hero__cta-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M19 12H5" />
                    <path d="M12 19l-7-7 7-7" />
                  </svg>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
