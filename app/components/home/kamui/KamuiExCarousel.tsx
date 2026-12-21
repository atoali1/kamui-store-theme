import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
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
import { KAMUI_EX_CHARACTERS, KAMUI_SECTION_BGS, type KamuiExCharacter } from './kamuiAssets';
import { carouselSizing, OVERLAPS } from './kamuiBlockOptions';
import { KamuiSectionStage } from './KamuiSectionStage';

export interface KamuiExCarouselProps {
  data?: Record<string, unknown> & { search_prefix?: string };
  /** When embedded inside KamuiSectionStage, omit outer container padding so edges align seamlessly. */
  embedded?: boolean;
}

const ORDERS = ['newest', 'oldest'] as const;

/** One gallery card, after merging merchant entries with the built-in roster. */
export interface KamuiExGalleryItem {
  key: string;
  image: string;
  name: string;
  href: string;
  accent: NonNullable<KamuiExCharacter['accent']>;
}

interface CharacterEntry extends Record<string, unknown> {
  image?: string;
  name?: unknown;
  url?: unknown;
  alt?: unknown;
}

/**
 * The gallery's cards. With no merchant characters it is the built-in roster of
 * all 38 EX characters, newest → oldest (or reversed with `order: oldest`); a
 * merchant list is shown exactly in the order it was arranged in the editor.
 */
export function resolveExGalleryItems(
  data: Record<string, unknown> | undefined,
  isEn: boolean,
  locale: string,
  isDev: boolean
): KamuiExGalleryItem[] {
  const entries = readCollection<CharacterEntry>(data?.characters).filter((c) => readUrl(c.image));
  if (entries.length) {
    return entries.map((entry, i) => ({
      key: `custom-${i}`,
      image: readUrl(entry.image),
      name: readText(entry.name, '', locale) || readText(entry.alt, '', locale),
      href: readUrl(entry.url, '/products'),
      accent: 'crimson',
    }));
  }
  const searchPrefix = readText(data?.search_prefix, '/search?q=');
  const order = readChoice(data?.order, ORDERS, 'newest');
  const roster = order === 'oldest' ? [...KAMUI_EX_CHARACTERS].reverse() : KAMUI_EX_CHARACTERS;
  return roster.map((character) => ({
    key: character.id,
    image: character.image,
    name: isEn ? character.nameEn : character.nameAr,
    href: isDev
      ? `/products?exChar=${encodeURIComponent(character.id)}`
      : `${searchPrefix}${encodeURIComponent(character.query)}`,
    accent: character.accent ?? 'crimson',
  }));
}

function ExCard({ item, priority }: { item: KamuiExGalleryItem; priority: boolean }) {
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
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          width={380}
          height={380}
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
 * Manual EX Character Gallery (home block `kamui-ex-carousel`).
 * Strictly manual browsing: NO infinite loop, NO autoplay, NO duplicated cards.
 * Supports mouse click-and-drag with momentum, touch swipe, trackpad scroll,
 * keyboard navigation (ArrowLeft/ArrowRight/Home/End), boundary-aware Prev/Next buttons,
 * drag-vs-click protection, and an interactive progress bar with live counter.
 * As a home block it sits on its panoramic section stage unless `show_stage` is off.
 */
export function KamuiExCarousel({ data, embedded = false }: KamuiExCarouselProps) {
  const { t, locale } = useTranslation();
  const isEn = locale === 'en';
  const items = resolveExGalleryItems(data, isEn, locale, import.meta.env.DEV);
  const totalCount = items.length;

  const showArrows = readBool(data?.show_arrows, true);
  const showProgress = readBool(data?.show_progress, true);
  const showCounter = readBool(data?.show_counter, true);
  const showNames = readBool(data?.show_names, true);
  const showPill = readBool(data?.show_ex_badge, true);
  const sizing = carouselSizing(data);

  const { trackRef, isDragging, canPrev, canNext, progress, prev, next, scrollToProgress } =
    useInteractiveCarousel({
      infinite: false,
      autoPlaySpeed: 0,
    });

  const currentIndex = Math.min(totalCount, Math.max(1, Math.round(progress * (totalCount - 1)) + 1));
  const fillPercent = Math.max(100 / Math.max(1, totalCount), progress * 100);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    const isRtl = getComputedStyle(el).direction === 'rtl';

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (isRtl) prev();
      else next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (isRtl) next();
      else prev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      scrollToProgress(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      scrollToProgress(1);
    }
  };

  const handleTrackClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const isRtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const rawRatio = isRtl
      ? (rect.right - e.clientX) / rect.width
      : (e.clientX - rect.left) / rect.width;
    scrollToProgress(Math.max(0, Math.min(1, rawRatio)));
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
        <button
          type="button"
          className="kamui-carousel-btn kamui-carousel-btn--prev"
          aria-label={t('blocks.home.reviews_prev', isEn ? 'Previous' : 'السابق')}
          disabled={!canPrev}
          onClick={prev}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>

        <div
          ref={trackRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className={`kamui-ex-carousel__viewport kamui-physics-track${isDragging ? ' is-dragging' : ''}`}
          role="region"
          aria-roledescription="carousel"
          aria-label={isEn ? 'Extreme Characters Gallery' : 'معرض شخصيات الإكستريم'}
        >
          {items.map((item, index) => (
            <ExCard key={item.key} item={item} priority={index < 4} />
          ))}
        </div>

        <button
          type="button"
          className="kamui-carousel-btn kamui-carousel-btn--next"
          aria-label={t('blocks.home.reviews_next', isEn ? 'Next' : 'التالي')}
          disabled={!canNext}
          onClick={next}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </div>

      {(showProgress || showCounter) && (
        <div className="kamui-ex-progress">
          {showProgress && (
            <div
              className="kamui-ex-progress__track"
              role="progressbar"
              aria-label={isEn ? 'Gallery scroll progress' : 'تقدم تصفح شخصيات الإكستريم'}
              aria-valuemin={1}
              aria-valuemax={totalCount}
              aria-valuenow={currentIndex}
              onClick={handleTrackClick}
            >
              <div
                className="kamui-ex-progress__fill"
                style={{ width: `${fillPercent.toFixed(2)}%` }}
              />
            </div>
          )}
          {showCounter && (
            <span className="kamui-ex-progress__counter" aria-live="polite">
              <bdi dir="ltr">
                {currentIndex} / {totalCount}
              </bdi>
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  const title = readText(
    data?.title,
    isEn ? 'Browse by EX Character' : 'تصفح حسب الاكستريم',
    locale
  );
  const anchor = readText(data?.anchor_id, 'kamui-ex-gallery');

  if (readBool(data?.show_stage, true)) {
    return (
      <KamuiSectionStage
        id={anchor}
        tone="ex-carousel"
        compact
        title={title}
        subtitle={readText(data?.subtitle, '', locale) || undefined}
        backgroundImage={readUrl(data?.bg_image, KAMUI_SECTION_BGS.exGallery)}
        darkBackgroundImage={readUrl(data?.bg_image_dark) || null}
        mobileBackgroundImage={readUrl(data?.bg_image_mobile) || null}
        mobileDarkBackgroundImage={readUrl(data?.bg_image_mobile_dark) || null}
        backgroundAlt={readText(data?.bg_alt, '', locale) || undefined}
        overlap={readChoice(data?.overlap, OVERLAPS, 'default')}
      >
        {body}
      </KamuiSectionStage>
    );
  }

  return (
    <section
      id={anchor}
      className="kamui-container kamui-ex-standalone"
      aria-label={title}
    >
      {body}
    </section>
  );
}
