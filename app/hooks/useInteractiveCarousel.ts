import { useCallback, useEffect, useRef, useState } from 'react';
import { forwardSign } from '../lib/scrollDirection';

export interface UseInteractiveCarouselOptions {
  /** Enable infinite seamless looping (expects duplicated/triplicated track content). */
  infinite?: boolean;
  /** Enable gentle continuous autoplay drift (px per second). Set 0 to disable completely. */
  autoPlaySpeed?: number;
  /** Idle delay (ms) before autoplay resumes after user interaction. */
  idleResumeMs?: number;
  /** Number of pixels to step on prev/next button click. If omitted, steps by one card or 72% viewport. */
  stepPx?: number;
}

/**
 * Lightweight, RTL/LTR-aware interactive carousel controller supporting:
 * - Mouse click-and-drag with smooth momentum glide and rubber-band edge resistance
 * - Native touch swipe and horizontal wheel/trackpad scrolling
 * - Drag-vs-click threshold (8px) to prevent accidental link navigation
 * - Accurate finite boundary states (`canPrev`, `canNext`, `progress` in [0, 1]) in both RTL & LTR
 * - Optional programmatic scrubbing (`scrollToProgress`) for interactive progress bars
 * - Strict opt-in autoplay (`autoPlaySpeed > 0`); zero background RAF when `autoPlaySpeed === 0`
 * - `prefers-reduced-motion` accessibility compliance
 */
export function useInteractiveCarousel({
  infinite = false,
  autoPlaySpeed = 0,
  idleResumeMs = 3200,
  stepPx,
}: UseInteractiveCarouselOptions = {}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canPrev, setCanPrev] = useState(infinite);
  const [canNext, setCanNext] = useState(true);
  const [progress, setProgress] = useState(0);

  // Mutable animation & interaction state kept in refs to avoid re-renders per frame
  const stateRef = useRef({
    pointerDown: false,
    dragged: false,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0, // px per ms
    pausedUntil: 0,
    hovered: false,
    focused: false,
    momentumRaf: 0,
    autoRaf: 0,
    suppressClickUntil: 0,
    initializedLoop: false,
    inView: true,
    overscroll: 0,
  });

  const pauseAutoplay = useCallback(
    (ms = idleResumeMs) => {
      if (!autoPlaySpeed) return;
      stateRef.current.pausedUntil = performance.now() + ms;
    },
    [autoPlaySpeed, idleResumeMs]
  );

  const normalizeInfinite = useCallback(
    (el: HTMLElement) => {
      if (!infinite) return;
      const third = el.scrollWidth / 3;
      if (third <= 10) return;

      const sign = forwardSign(el); // +1 in LTR, -1 in RTL
      const pos = el.scrollLeft * sign;

      if (pos < third * 0.5) {
        el.scrollLeft = (pos + third) * sign;
      } else if (pos >= third * 1.5) {
        el.scrollLeft = (pos - third) * sign;
      }
    },
    [infinite]
  );

  const updateNavState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    if (infinite) {
      setCanPrev(true);
      setCanNext(true);
      setProgress(0);
      return;
    }

    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    if (max <= 2) {
      setCanPrev(false);
      setCanNext(false);
      setProgress(0);
      return;
    }

    const sign = forwardSign(el);
    // Modern Chrome/Firefox/Safari use negative scrollLeft in RTL (0 -> -max),
    // so `el.scrollLeft * sign` is always 0 at the logical start and `max` at the logical end.
    const signedPos = el.scrollLeft * sign;
    const pos = Math.max(0, Math.min(max, signedPos < 0 ? Math.abs(el.scrollLeft) : signedPos));
    const ratio = Math.max(0, Math.min(1, pos / max));

    setCanPrev(pos > 4);
    setCanNext(pos < max - 4);
    setProgress(ratio);
  }, [infinite]);

  // Initialize bounds & listen to scroll / resize
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const init = () => {
      if (infinite && !stateRef.current.initializedLoop && el.scrollWidth > el.clientWidth) {
        const third = el.scrollWidth / 3;
        const sign = forwardSign(el);
        el.scrollLeft = third * sign;
        stateRef.current.initializedLoop = true;
      }
      updateNavState();
    };

    init();
    const rafInit = requestAnimationFrame(init);

    const ro = new ResizeObserver(init);
    ro.observe(el);

    const onScroll = () => {
      normalizeInfinite(el);
      updateNavState();
    };
    el.addEventListener('scroll', onScroll, { passive: true });

    // Pause autoplay RAF completely whenever carousel is off-screen
    let io: IntersectionObserver | null = null;
    if (autoPlaySpeed > 0 && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          stateRef.current.inView = !!entry?.isIntersecting;
        },
        { rootMargin: '120px 0px' }
      );
      io.observe(el);
    }

    return () => {
      cancelAnimationFrame(rafInit);
      ro.disconnect();
      io?.disconnect();
      el.removeEventListener('scroll', onScroll);
    };
  }, [autoPlaySpeed, infinite, normalizeInfinite, updateNavState]);

  // Continuous gentle autoplay loop (strictly disabled when autoPlaySpeed <= 0)
  useEffect(() => {
    if (!autoPlaySpeed || autoPlaySpeed <= 0) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastTs = performance.now();
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(0, now - lastTs));
      lastTs = now;
      const st = stateRef.current;
      const el = trackRef.current;

      if (
        el &&
        st.inView &&
        !mq.matches &&
        !st.pointerDown &&
        !st.hovered &&
        !st.focused &&
        now >= st.pausedUntil &&
        Math.abs(st.velocity) < 0.02
      ) {
        const sign = forwardSign(el);
        carry += (autoPlaySpeed * dt) / 1000;
        const whole = Math.trunc(carry);
        if (whole !== 0) {
          carry -= whole;
          el.scrollLeft += whole * sign;
          normalizeInfinite(el);
        }
      }

      st.autoRaf = requestAnimationFrame(tick);
    };

    stateRef.current.autoRaf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(stateRef.current.autoRaf);
  }, [autoPlaySpeed, normalizeInfinite]);

  // Mouse click-and-drag + momentum + drag-vs-click discrimination
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const stopMomentum = () => {
      if (stateRef.current.momentumRaf) {
        cancelAnimationFrame(stateRef.current.momentumRaf);
        stateRef.current.momentumRaf = 0;
      }
      stateRef.current.velocity = 0;
      el.classList.remove('is-gliding');
    };

    const onPointerDown = (e: PointerEvent) => {
      // Touch uses native momentum scrolling
      if (e.pointerType === 'touch') {
        stopMomentum();
        pauseAutoplay();
        return;
      }
      if (e.button !== 0) return;

      stopMomentum();
      pauseAutoplay();

      const st = stateRef.current;
      st.pointerDown = true;
      st.dragged = false;
      st.startX = e.clientX;
      st.startY = e.clientY;
      st.startScrollLeft = el.scrollLeft;
      st.lastX = e.clientX;
      st.lastTime = performance.now();
      st.velocity = 0;
      setIsDragging(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.pointerDown) return;

      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      if (!st.dragged && Math.hypot(dx, dy) > 8) {
        st.dragged = true;
      }

      if (st.dragged) {
        e.preventDefault();
        const rawTarget = st.startScrollLeft - dx;
        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
        el.scrollLeft = rawTarget;
        normalizeInfinite(el);
        updateNavState();

        // Rubber-band edge resistance when pulling past finite carousel bounds
        if (!infinite && maxScroll > 0) {
          const sign = forwardSign(el);
          const minBound = sign > 0 ? 0 : -maxScroll;
          const maxBound = sign > 0 ? maxScroll : 0;
          let over = 0;
          if (rawTarget < minBound) over = (minBound - rawTarget) * 0.22;
          else if (rawTarget > maxBound) over = (maxBound - rawTarget) * 0.22;
          const clampedOver = Math.max(-40, Math.min(40, over));
          st.overscroll = clampedOver;
          el.style.setProperty('--carousel-overscroll', `${clampedOver.toFixed(1)}px`);
        }

        const now = performance.now();
        const dt = Math.max(1, now - st.lastTime);
        const instantVel = (st.lastX - e.clientX) / dt; // px/ms in scrollLeft space
        st.velocity = st.velocity * 0.6 + instantVel * 0.4;
        const skew = Math.max(-1.8, Math.min(1.8, st.velocity * 1.1));
        el.style.setProperty('--carousel-skew', `${skew.toFixed(2)}deg`);
        st.lastX = e.clientX;
        st.lastTime = now;
      }
    };

    const onPointerUp = () => {
      const st = stateRef.current;
      if (!st.pointerDown) return;
      st.pointerDown = false;
      setIsDragging(false);

      // Spring-release rubber-band overscroll and velocity skew smoothly
      if (st.overscroll !== 0) {
        st.overscroll = 0;
        el.style.setProperty('--carousel-overscroll', '0px');
      }
      el.style.setProperty('--carousel-skew', '0deg');

      if (st.dragged) {
        st.suppressClickUntil = performance.now() + 280;
        pauseAutoplay();

        // Smooth momentum glide after mouse drag release
        let v = st.velocity;
        if (Math.abs(v) >= 0.05) {
          el.classList.add('is-gliding');
          let last = performance.now();
          const glide = (now: number) => {
            const dt = Math.min(32, now - last);
            last = now;
            if (Math.abs(v) < 0.03) {
              st.velocity = 0;
              st.momentumRaf = 0;
              el.classList.remove('is-gliding');
              el.style.setProperty('--carousel-skew', '0deg');
              updateNavState();
              return;
            }
            const prevScroll = el.scrollLeft;
            el.scrollLeft += v * dt;
            normalizeInfinite(el);
            updateNavState();
            // Stop immediately if we hit a finite boundary
            if (!infinite && Math.abs(el.scrollLeft - prevScroll) < 0.1 && Math.abs(v * dt) > 0.5) {
              st.velocity = 0;
              st.momentumRaf = 0;
              el.classList.remove('is-gliding');
              el.style.setProperty('--carousel-skew', '0deg');
              updateNavState();
              return;
            }
            v *= Math.pow(0.935, dt / 16);
            st.velocity = v;
            const skew = Math.max(-1.5, Math.min(1.5, v * 0.9));
            el.style.setProperty('--carousel-skew', `${skew.toFixed(2)}deg`);
            st.momentumRaf = requestAnimationFrame(glide);
          };
          st.momentumRaf = requestAnimationFrame(glide);
        } else {
          updateNavState();
        }
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() < stateRef.current.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onWheel = () => pauseAutoplay();
    const onTouchStart = () => {
      stopMomentum();
      pauseAutoplay();
    };
    const onTouchEnd = () => pauseAutoplay();
    const onMouseEnter = () => {
      stateRef.current.hovered = true;
    };
    const onMouseLeave = () => {
      stateRef.current.hovered = false;
      if (!stateRef.current.pointerDown) pauseAutoplay(900);
    };
    const onFocusIn = () => {
      stateRef.current.focused = true;
    };
    const onFocusOut = () => {
      stateRef.current.focused = false;
      pauseAutoplay(1200);
    };

    const onDragStart = (e: DragEvent) => e.preventDefault();

    el.addEventListener('dragstart', onDragStart);
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('click', onClickCapture, true);
    el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('mouseenter', onMouseEnter);
    el.addEventListener('mouseleave', onMouseLeave);
    el.addEventListener('focusin', onFocusIn);
    el.addEventListener('focusout', onFocusOut);

    return () => {
      stopMomentum();
      el.removeEventListener('dragstart', onDragStart);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('click', onClickCapture, true);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('mouseenter', onMouseEnter);
      el.removeEventListener('mouseleave', onMouseLeave);
      el.removeEventListener('focusin', onFocusIn);
      el.removeEventListener('focusout', onFocusOut);
    };
  }, [infinite, normalizeInfinite, pauseAutoplay, updateNavState]);

  const stepBy = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el) return;
      pauseAutoplay();
      const sign = forwardSign(el);
      const firstChild = el.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 16;
      const computedStep =
        stepPx ?? (firstChild ? firstChild.offsetWidth + gap : Math.round(el.clientWidth * 0.72));
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollBy({
        left: direction * computedStep * sign,
        behavior: reduced ? 'auto' : 'smooth',
      });
    },
    [pauseAutoplay, stepPx]
  );

  const scrollToProgress = useCallback(
    (ratio: number) => {
      const el = trackRef.current;
      if (!el || infinite) return;
      const clamped = Math.max(0, Math.min(1, ratio));
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      const sign = forwardSign(el);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollTo({
        left: clamped * max * sign,
        behavior: reduced ? 'auto' : 'smooth',
      });
    },
    [infinite]
  );

  return {
    trackRef,
    isDragging,
    canPrev,
    canNext,
    progress,
    prev: () => stepBy(-1),
    next: () => stepBy(1),
    scrollToProgress,
  };
}
