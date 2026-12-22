import type { ReactNode } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useKamuiTheme } from '../../../hooks/useKamuiTheme';
import type { KamuiArt } from './kamuiAssets';
import { readImageSet, resolveThemedImage, type Overlap } from './kamuiBlockOptions';
import { KamuiThemedImage } from './KamuiThemedImage';

export type KamuiStageTone = 'gems' | 'ex-carousel' | 'ex-tiers' | 'gems-ex' | 'custom';

export interface KamuiSectionStageProps {
  /** Anchor id, e.g. `kamui-ex-gallery` for links that jump to the section. */
  id?: string;
  tone: KamuiStageTone;
  /** Section name: the accessible heading, and the visible one when there is no artwork. */
  title: string;
  subtitle?: string;
  /** Small label above the visible heading. */
  kicker?: string;
  /** Raw block data; its `bg_image*` uploads replace the built-in artwork. */
  data?: Record<string, unknown>;
  /** Built-in artwork (its top band already carries the section's name). */
  art?: KamuiArt;
  artAlt?: string;
  /** Page opened from the artwork; the content on top keeps its own links. */
  url?: string;
  /** Writes the title over the artwork too, for an upload without copy. */
  showTitle?: boolean;
  /** How far the content covers the artwork. */
  overlap?: Overlap;
  children: ReactNode;
}

/**
 * A homepage section: its artwork is a real backdrop. The top band of the picture shows the
 * section's name, and the cards (or the EX gallery) sit over the rest, where the picture fades
 * into the page. The same artwork serves light and dark mode unless a dark one is uploaded.
 */
export function KamuiSectionStage({
  id,
  tone,
  title,
  subtitle,
  kicker,
  data,
  art,
  artAlt,
  url,
  showTitle = false,
  overlap = 'default',
  children,
}: KamuiSectionStageProps) {
  const { isDark } = useKamuiTheme();
  const { desktop, mobile } = resolveThemedImage(readImageSet(data, BACKDROP_FIELDS), isDark, art);
  const hasArt = !!desktop;
  const titleOverArt = hasArt && showTitle;

  const heading = (
    <div className="kamui-stage__header">
      {kicker && <span className="kamui-stage__kicker">{kicker}</span>}
      <h2 className="kamui-stage__heading">{title}</h2>
      {subtitle && <p className="kamui-stage__sub">{subtitle}</p>}
    </div>
  );
  const picture = hasArt && (
    <KamuiThemedImage
      desktop={desktop}
      mobile={mobile}
      alt={artAlt ?? ''}
      className="kamui-stage__art"
      width={1760}
      height={733}
    />
  );

  const stageClass = [
    'kamui-stage',
    `kamui-stage--${tone}`,
    !hasArt && 'kamui-stage--no-art',
    titleOverArt && 'kamui-stage--titled',
    overlap !== 'default' && `kamui-stage--overlap-${overlap}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section id={id || undefined} className={stageClass} aria-label={title} data-reveal="stage">
      <div className="kamui-container">
        {hasArt && !titleOverArt && title && <h2 className="sr-only">{title}</h2>}
        {!hasArt && title && heading}
        <div className="kamui-stage__panel">
          {picture &&
            (url ? (
              <Link to={url} className="kamui-stage__backdrop" aria-label={artAlt || title}>
                {picture}
              </Link>
            ) : (
              <div className="kamui-stage__backdrop">{picture}</div>
            ))}
          {titleOverArt && heading}
          <div className="kamui-stage__overlap">{children}</div>
        </div>
      </div>
    </section>
  );
}

const BACKDROP_FIELDS = {
  light: 'bg_image',
  dark: 'bg_image_dark',
  mobileLight: 'bg_image_mobile',
  mobileDark: 'bg_image_mobile_dark',
} as const;
