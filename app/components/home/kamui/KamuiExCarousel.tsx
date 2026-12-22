import type { CSSProperties, KeyboardEvent, MouseEvent, SyntheticEvent } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useInteractiveCarousel } from '../../../hooks/useInteractiveCarousel';
import {
  readBool,
  readChoice,
  readCollection,
  readText,
  readUrl,
} from '../../../lib/theme/settingsValue';
import { CarouselArrow } from './CarouselArrow';
import {
  KAMUI_EX_CHARACTERS,
  KAMUI_LINKS,
  KAMUI_STAGE_ART,
  kamuiExImage,
  kamuiExMini,
  type KamuiExCharacter,
} from './kamuiAssets';
import { carouselSizing, OVERLAPS } from './kamuiBlockOptions';
import { KamuiSectionStage } from './KamuiSectionStage';

export interface KamuiExCarouselProps {
  data?: Record<string, unknown> & { search_prefix?: string };
}

const ORDERS = ['newest', 'oldest'] as const;

/** One gallery card, after merging merchant entries with the built-in roster. */
export interface KamuiExGalleryItem {
  key: string;
  image: string;
  /** Shown when `image` cannot be loaded. */
  fallback?: string;
  name: string;
  href: string;
  accent: KamuiExCharacter['accent'];
}

interface CharacterEntry extends Record<string, unknown> {
  image?: string;
  name?: unknown;
  url?: unknown;
  alt?: unknown;
}

/**
 * The gallery's cards. With no merchant characters it is the built-in roster of all 38 EX
 * characters, newest → oldest (or reversed with `order: oldest`), each opening a store
 * search; a merchant list is shown exactly in the order it was arranged in the editor.
 */
export function resolveExGalleryItems(
  data: Record<string, unknown> | undefined,
  t: (key: string) => string,
  locale: string
): KamuiExGalleryItem[] {
  const entries = readCollection<CharacterEntry>(data?.characters).filter((c) => readUrl(c.image));
  if (entries.length) {
    return entries.map((entry, i) => ({
      key: `custom-${i}`,
      image: readUrl(entry.image),
      name: readText(entry.name, '', locale) || readText(entry.alt, '', locale),
      href: readUrl(entry.url, KAMUI_LINKS.offers),
      accent: 'crimson',
    }));
  }
  const searchPrefix = readText(data?.search_prefix, '/search?q=');
  const order = readChoice(data?.order, ORDERS, 'newest');
  const roster = order === 'oldest' ? [...KAMUI_EX_CHARACTERS].reverse() : KAMUI_EX_CHARACTERS;
  return roster.map(({ id, query, accent }) => ({
    key: id,
    image: kamuiExImage(id),
    fallback: kamuiExMini(id),
    name: t(`kamui.ex.${id}`),
    href: `${searchPrefix}${encodeURIComponent(query)}`,
    accent,
  }));
}

function ExCard({ item }: { item: KamuiExGalleryItem }) {
  const useFallback = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (item.fallback && !img.src.endsWith(item.fallback)) img.src = item.fallback;
  };
  return (
    <Link
      to={item.href}
      className={`kamui-ex-card kamui-ex-card--${item.accent}`}
      aria-label={item.name || undefined}
      title={item.name || undefined}
    >
      <span className="kamui-ex-card__pill" aria-hidden="true">
        EX
      </span>
      <div className="kamui-ex-card__stage">
        <span className="kamui-ex-card__halo" aria-hidden="true" />
        <img
          src={item.image}
          alt={item.name}
          className="kamui-ex-card__img"
          loading="lazy"
          decoding="async"
          draggable={false}
          width={320}
          height={320}
          onError={useFallback}
        />
      </div>
      {item.name && (
        <div className="kamui-ex-card__caption">
          <span className="kamui-ex-card__name">{item.name}</span>
        </div>
      )}
    </Link>
  );
}

/**
 * EX character gallery (home block `kamui-ex-carousel`), browsed by hand only: no loop, no
 * autoplay, no duplicated cards. Mouse drag with momentum, touch swipe, trackpad, arrow /
 * Home / End keys, arrows that stop at the ends, and a progress bar with a counter.
 */
export function KamuiExCarousel({ data }: KamuiExCarouselProps) {
  const { t, locale } = useTranslation();
  const items = resolveExGalleryItems(data, t, locale);
  const totalCount = items.length;

  const showArrows = readBool(data?.show_arrows, true);
  const showProgress = readBool(data?.show_progress, true);
  const showCounter = readBool(data?.show_counter, true);
  const showNames = readBool(data?.show_names, true);
  const showPill = readBool(data?.show_ex_badge, true);
  const sizing = carouselSizing(data);

  const { trackRef, isDragging, canPrev, canNext, progress, prev, next, scrollToProgress } =
    useInteractiveCarousel({ infinite: false, autoPlaySpeed: 0 });

  const currentIndex = Math.min(totalCount, Math.max(1, Math.round(progress * (totalCount - 1)) + 1));
  const fillPercent = Math.max(100 / Math.max(1, totalCount), progress * 100);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    const isRtl = getComputedStyle(el).direction === 'rtl';
    const actions: Record<string, () => void> = {
      ArrowRight: isRtl ? prev : next,
      ArrowLeft: isRtl ? next : prev,
      Home: () => scrollToProgress(0),
      End: () => scrollToProgress(1),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  const handleTrackClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const isRtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const offset = isRtl ? rect.right - e.clientX : e.clientX - rect.left;
    scrollToProgress(Math.max(0, Math.min(1, offset / rect.width)));
  };

  if (!totalCount) return null;

  const galleryClass = [
    'kamui-ex-gallery',
    sizing.sized && 'kamui-carousel-sized',
    !showNames && 'kamui-ex-gallery--no-names',
    !showPill && 'kamui-ex-gallery--no-pill',
    !showArrows && 'kamui-carousel--no-arrows',
  ]
    .filter(Boolean)
    .join(' ');

  const body = (
    <div className={galleryClass} {...sizing.attrs} style={sizing.style as CSSProperties}>
      <div className="kamui-ex-carousel">
        <CarouselArrow
          dir="prev"
          className="kamui-carousel-btn"
          label={t('blocks.home.reviews_prev', 'Previous')}
          disabled={!canPrev}
          onClick={prev}
        />
        <div
          ref={trackRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className={`kamui-ex-carousel__viewport kamui-physics-track${isDragging ? ' is-dragging' : ''}`}
          role="region"
          aria-roledescription="carousel"
          aria-label={t('kamui.ex.gallery', 'EX characters')}
        >
          {items.map((item) => (
            <ExCard key={item.key} item={item} />
          ))}
        </div>
        <CarouselArrow
          dir="next"
          className="kamui-carousel-btn"
          label={t('blocks.home.reviews_next', 'Next')}
          disabled={!canNext}
          onClick={next}
        />
      </div>

      {(showProgress || showCounter) && (
        <div className="kamui-ex-progress">
          {showProgress && (
            <div
              className="kamui-ex-progress__track"
              role="progressbar"
              aria-label={t('kamui.ex.progress', 'Gallery progress')}
              aria-valuemin={1}
              aria-valuemax={totalCount}
              aria-valuenow={currentIndex}
              onClick={handleTrackClick}
            >
              <div className="kamui-ex-progress__fill" style={{ width: `${fillPercent.toFixed(2)}%` }} />
            </div>
          )}
          {showCounter && (
            <span className="kamui-ex-progress__counter">
              <bdi dir="ltr">
                {currentIndex} / {totalCount}
              </bdi>
            </span>
          )}
        </div>
      )}
    </div>
  );

  const title = readText(data?.title, t('kamui.stage.ex_gallery', 'Browse by EX'), locale);
  const anchor = readText(data?.anchor_id, 'kamui-ex-gallery');

  if (!readBool(data?.show_stage, true)) {
    return (
      <section id={anchor} className="kamui-container kamui-ex-standalone" aria-label={title}>
        {body}
      </section>
    );
  }

  return (
    <KamuiSectionStage
      id={anchor}
      tone="ex-carousel"
      title={title}
      subtitle={readText(data?.subtitle, '', locale) || undefined}
      data={data}
      art={KAMUI_STAGE_ART.exGallery}
      artAlt={readText(data?.bg_alt, '', locale) || undefined}
      url={readUrl(data?.url, KAMUI_LINKS.exAll)}
      showTitle={readBool(data?.show_title, false)}
      overlap={readChoice(data?.overlap, OVERLAPS, 'default')}
    >
      {body}
    </KamuiSectionStage>
  );
}
