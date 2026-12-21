import type { CSSProperties, ReactNode } from 'react';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import type { Overlap } from './kamuiBlockOptions';

export type KamuiStageTone = 'gems' | 'ex-carousel' | 'ex-tiers' | 'gems-ex' | 'custom';

/**
 * `overlap`: the cards overlap the lower edge of the artwork (EX tiers, Gems + EX).
 * `cards-top`: the cards come first and the artwork sits behind their lower half,
 * extending downward; its lower band carries the section title (Gems).
 */
export type KamuiStageLayout = 'overlap' | 'cards-top';

/** Geometry of the `cards-top` layout (all unitless; see kamui-home-layout.scss). */
export interface KamuiStageGeometry {
  /** Card width ÷ height, phones (< 640px) and wider screens. */
  cardRatioMobile: number;
  cardRatioDesktop: number;
  columnsMobile: number;
  columnsDesktop: number;
  /** Share of the card height the artwork sits behind (0 = starts under the cards). */
  cover: number;
  /** CSS object-position of the artwork on wider screens. */
  artPosition?: string;
}

export interface KamuiSectionStageProps {
  /** Optional anchor ID (e.g., `kamui-ex-gallery` for smooth drawer jump links). */
  id?: string;
  /** Panoramic section artwork for light mode (desktop). */
  backgroundImage?: string;
  /** Dark-mode artwork; without it dark mode shows the Obsidian Crimson stage header instead of bright light art. */
  darkBackgroundImage?: string | null;
  /** Phone artwork for light mode (falls back to `backgroundImage`). */
  mobileBackgroundImage?: string | null;
  /** Phone artwork for dark mode (falls back to `darkBackgroundImage`). */
  mobileDarkBackgroundImage?: string | null;
  /** Alternative text for the artwork (defaults to `title`). */
  backgroundAlt?: string;
  /** Visual gradient & atmosphere tone matching the section's theme. */
  tone: KamuiStageTone;
  /** Accessible label & fallback upper-region display title when panoramic artwork is not supplied. */
  title: string;
  subtitle?: string;
  /** Small label above the fallback title. */
  kicker?: string;
  /** Overlapping category grid or interactive EX gallery positioned over the lower backdrop region. */
  children: ReactNode;
  /** Compact height variant for the EX character gallery backdrop. */
  compact?: boolean;
  /** How far the content overlaps the artwork (`default` = built-in). */
  overlap?: Overlap;
  /** Scroll parallax on the artwork. */
  parallax?: boolean;
  layout?: KamuiStageLayout;
  geometry?: KamuiStageGeometry;
}

/**
 * Integrated panoramic section stage with multi-layer scroll parallax
 * and choreographed progressive entrance reveal.
 * In dark mode without a dedicated dark artwork, renders the Obsidian Crimson
 * dark atmospheric stage header (`kamui-stage__header-art`) instead of bright light-mode art.
 */
export function KamuiSectionStage({
  id,
  backgroundImage,
  darkBackgroundImage,
  mobileBackgroundImage,
  mobileDarkBackgroundImage,
  backgroundAlt,
  tone,
  title,
  subtitle,
  kicker = 'KAMUI STORE',
  children,
  compact = false,
  overlap = 'default',
  parallax = true,
  layout = 'overlap',
  geometry,
}: KamuiSectionStageProps) {
  const cardsTop = layout === 'cards-top';
  const { isDark } = useKamuiTheme();
  const desktopArt = (isDark ? darkBackgroundImage : backgroundImage) || undefined;
  const mobileArt =
    (isDark ? mobileDarkBackgroundImage || darkBackgroundImage : mobileBackgroundImage || backgroundImage) ||
    undefined;
  const hasArt = !!(desktopArt || mobileArt);
  const hasMobileVariant = !!mobileArt && mobileArt !== desktopArt;
  // cards-top: artwork parallax would slide the title band out of its slot.
  const artParallax = parallax && !cardsTop ? '22' : undefined;
  const isDarkFallback = isDark && !hasArt;
  const alt = backgroundAlt || title;

  const headerArt = (
    <div className="kamui-stage__header-art" data-parallax={parallax && !cardsTop ? '14' : undefined} aria-hidden="true">
      {kicker && <span className="kamui-stage__kicker">{kicker}</span>}
      <span className="kamui-stage__heading">{title}</span>
      {subtitle && <span className="kamui-stage__sub">{subtitle}</span>}
    </div>
  );

  const stageStyle: Record<string, string> = {};
  if (cardsTop && geometry) {
    stageStyle['--ks-card-r-m'] = String(geometry.cardRatioMobile);
    stageStyle['--ks-card-r-d'] = String(geometry.cardRatioDesktop);
    stageStyle['--ks-cols-m'] = String(geometry.columnsMobile);
    stageStyle['--ks-cols-d'] = String(geometry.columnsDesktop);
    stageStyle['--ks-cover'] = String(geometry.cover);
    if (geometry.artPosition) stageStyle['--ks-art-pos'] = geometry.artPosition;
  }

  const backdrop = (
        <div className={`kamui-stage__backdrop${hasMobileVariant ? ' kamui-stage__backdrop--has-mobile' : ''}`}>
          {desktopArt ? (
            <img
              src={desktopArt}
              alt={alt}
              className={`kamui-stage__art${hasMobileVariant ? ' kamui-stage__art--desktop' : ''}`}
              data-parallax={artParallax}
              loading="lazy"
              decoding="async"
            />
          ) : (
            hasMobileVariant && <div className="kamui-stage__art--desktop">{headerArt}</div>
          )}
          {hasMobileVariant && (
            <img
              src={mobileArt}
              alt={alt}
              className="kamui-stage__art kamui-stage__art--mobile"
              data-parallax={artParallax}
              loading="lazy"
              decoding="async"
            />
          )}
          {!hasArt && headerArt}
          <div className="kamui-stage__fade" aria-hidden="true" />
        </div>
  );
  const cards = <div className="kamui-stage__overlap">{children}</div>;

  return (
    <section
      id={id || undefined}
      className={`kamui-stage kamui-stage--${tone}${compact ? ' kamui-stage--compact' : ''}${
        hasArt ? ' kamui-stage--has-art' : ''
      }${isDarkFallback ? ' kamui-stage--dark-fallback' : ''}${
        overlap !== 'default' ? ` kamui-stage--overlap-${overlap}` : ''
      }${cardsTop ? ' kamui-stage--cards-top' : ''}${
        cardsTop && mobileArt && !hasMobileVariant ? ' kamui-stage--no-mobile-art' : ''
      }`}
      aria-label={title}
      data-reveal="stage"
      style={stageStyle as CSSProperties}
    >
      <div className="kamui-container">
        {cardsTop ? cards : backdrop}
        {cardsTop ? backdrop : cards}
      </div>
    </section>
  );
}
