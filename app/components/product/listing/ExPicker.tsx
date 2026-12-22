import { useEffect } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useInteractiveCarousel } from '../../../hooks/useInteractiveCarousel';
import { forwardSign } from '../../../lib/scrollDirection';
import { CarouselArrow } from '../../home/kamui/CarouselArrow';
import { KAMUI_EX_CHARACTERS, kamuiExMini } from '../../home/kamui/kamuiAssets';
import { charactersForQuery, rememberCharacter, usePickedCharacter } from './listingData';

/**
 * The strip of EX characters above every product list. Each one opens the store's own search
 * for its name; on a search page (`query`) the matching one is marked and brought into view.
 */
export function ExPicker({ query = '' }: { query?: string }) {
  const { t } = useTranslation();
  const { trackRef, isDragging, canPrev, canNext } = useInteractiveCarousel();
  const picked = usePickedCharacter(query);

  const matches = charactersForQuery(query);
  const active = picked && matches.includes(picked) ? [picked] : matches;
  const activeKey = active.join();

  useEffect(() => {
    const track = trackRef.current;
    const item = track?.querySelector('.is-active');
    if (!track || !item) return;
    // Only the strip moves: `scrollIntoView` would scroll the page too.
    const strip = track.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    track.scrollLeft += box.left + box.width / 2 - (strip.left + strip.width / 2);
  }, [activeKey, trackRef]);

  /** The arrows turn most of a screen at once: there are 38 characters. */
  const turn = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * forwardSign(track) * Math.max(160, track.clientWidth * 0.8),
      behavior: still ? 'auto' : 'smooth',
    });
  };

  const title = t('kamui.listing.ex_title', 'Browse by EX character');

  return (
    <section className="kamui-ex-picker" aria-label={title}>
      <div className="kamui-ex-picker__head">
        <h2 className="kamui-ex-picker__title">{title}</h2>
        <p className="kamui-ex-picker__hint">
          {t('kamui.listing.ex_hint', 'Pick a character to see matching accounts')}
        </p>
        <div className="kamui-ex-picker__nav">
          <CarouselArrow
            dir="prev"
            label={t('blocks.home.reviews_prev', 'Previous')}
            disabled={!canPrev}
            onClick={() => turn(-1)}
          />
          <CarouselArrow
            dir="next"
            label={t('blocks.home.reviews_next', 'Next')}
            disabled={!canNext}
            onClick={() => turn(1)}
          />
        </div>
      </div>

      <div
        ref={trackRef}
        className={`kamui-ex-picker__track${isDragging ? ' is-dragging' : ''}`}
        role="list"
      >
        {KAMUI_EX_CHARACTERS.map(({ id, query: word }) => {
          const isActive = active.includes(id);
          return (
            <div key={id} className="kamui-ex-picker__cell" role="listitem">
              <Link
                to={`/search?q=${encodeURIComponent(word)}`}
                className={`kamui-ex-picker__item${isActive ? ' is-active' : ''}`}
                // The mouse crosses many of them: no request for each one it passes.
                preload={false}
                onClick={() => rememberCharacter(id)}
              >
                <span className="kamui-ex-picker__thumb">
                  <img
                    src={kamuiExMini(id)}
                    alt=""
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                  />
                  {isActive && (
                    <svg className="kamui-ex-picker__check" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4.5 8.3 7 10.8l4.6-5.2" />
                    </svg>
                  )}
                </span>
                <span className="kamui-ex-picker__name">{t(`kamui.ex.${id}`)}</span>
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
