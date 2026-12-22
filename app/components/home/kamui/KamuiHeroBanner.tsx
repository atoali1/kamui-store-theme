import type { CSSProperties, RefObject } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import { useMagnetic, useMotionIntensity } from '../../../hooks/useMotionSystem';
import { readBool, readChoice, readText, readUrl } from '../../../lib/theme/settingsValue';
import { KAMUI_HERO_ART, KAMUI_LINKS } from './kamuiAssets';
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
 * Main banner (home block `kamui-hero-banner`): one picture that is a single link.
 *
 * The built-in artwork already carries its own copy, so nothing is layered over it.
 * A merchant who uploads a picture without copy can switch on the theme's own text
 * (`show_content`). Desktop / mobile × light / dark uploads fall back to one another,
 * then to the built-in artwork.
 */
export function KamuiHeroBanner({ data }: KamuiHeroBannerProps) {
  const { t, locale } = useTranslation();
  const { isDark } = useKamuiTheme();
  const text = (id: string, fallback: string) => readText(data?.[id], fallback, locale);

  const images = readImageSet(data, {
    light: 'image',
    dark: 'image_dark',
    mobileLight: 'mobile_image',
    mobileDark: 'mobile_image_dark',
  });
  const { desktop, mobile, usesDarkArt } = resolveThemedImage(images, isDark, KAMUI_HERO_ART);

  const url = readUrl(data?.cta_url, KAMUI_LINKS.offers);
  const alt = text('image_alt', t('kamui.hero.alt', 'Kamui Store'));
  const showContent = readBool(data?.show_content, false);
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

  const style: Record<string, string> = {};
  if (ratio) style['--kamui-hero-ratio'] = ratio;
  if (mobileRatio) style['--kamui-hero-ratio-m'] = mobileRatio;
  if (position) style['--kamui-hero-position'] = position;
  if (mobilePosition) style['--kamui-hero-position-m'] = mobilePosition;
  if (radius) style.borderRadius = radius;

  const heroClass = [
    'kamui-hero',
    enableAnimation && 'kamui-hero--animated',
    lightText && 'kamui-hero--text-light',
    contentPosition !== 'start' && `kamui-hero--content-${contentPosition}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className="kamui-container kamui-hero-wrap" aria-label={alt}>
      <div className={heroClass} data-reveal="hero" style={style as CSSProperties}>
        <Link to={url} className="kamui-hero__link" aria-label={alt}>
          <KamuiThemedImage
            desktop={desktop}
            mobile={mobile}
            alt={alt}
            className="kamui-hero__art"
            width={2160}
            height={720}
            priority={priority}
          />
        </Link>
        {showContent && <HeroContent data={data} url={url} text={text} />}
      </div>
    </section>
  );
}

/** Optional copy and button over a merchant's own picture. */
function HeroContent({
  data,
  url,
  text,
}: {
  data: KamuiHeroBannerProps['data'];
  url: string;
  text: (id: string, fallback: string) => string;
}) {
  const { t } = useTranslation();
  const magneticRef = useMagnetic(useMotionIntensity(), 0.24) as RefObject<HTMLDivElement>;
  const kicker = text('badge', t('kamui.hero.badge', 'KAMUI STORE'));
  const title = text('title', t('kamui.hero.title', 'Bounty Rush Accounts'));
  const accent = text('title_accent', '');
  const subtitle = text('subtitle', t('kamui.hero.subtitle', ''));
  const ctaLabel = text('cta_label', t('kamui.hero.cta', 'Explore Accounts'));

  return (
    <div className="kamui-hero__content">
      {kicker && (
        <span className="kamui-hero__kicker">
          <span className="kamui-hero__kicker-dot" aria-hidden="true" />
          {kicker}
        </span>
      )}
      <h2 className="kamui-hero__title">
        <span>{title}</span>
        {accent && <span className="kamui-hero__title-accent">{accent}</span>}
      </h2>
      {subtitle && <p className="kamui-hero__subtitle">{subtitle}</p>}
      {readBool(data?.show_cta, true) && ctaLabel && (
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
  );
}
