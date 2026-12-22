import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import {
  allowsMotion,
  MOTION_EASING,
  parseMotionSetting,
  resolveMotionIntensity,
  type MotionIntensity,
} from '../lib/motion/tokens';

/**
 * Reads the merchant's `motion_intensity` setting from Salla's `twilight.json`,
 * honors `prefers-reduced-motion` and low-power device detection, and reflects
 * the resolved level onto `<html data-motion="...">`.
 */
export function useMotionIntensity(): MotionIntensity {
  const { theme } = useTwilight();
  const configured = parseMotionSetting(
    (theme?.settings as Record<string, unknown> | undefined)?.motion_intensity
  );
  const [effective, setEffective] = useState<MotionIntensity>(configured);

  useEffect(() => {
    const sync = () => {
      const next = resolveMotionIntensity(configured);
      setEffective(next);
      document.documentElement.dataset.motion = next;
    };
    sync();
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [configured]);

  return effective;
}

/**
 * FLIP (First, Last, Invert, Play) fluid layout transition hook.
 * Whenever `depsKey` changes (filtering, sorting, grid/list toggle), every child
 * with `[data-flip-id]` smoothly glides via GPU WAAPI transform to its new slot.
 */
export function useFlipList(depsKey: string, intensity: MotionIntensity) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  // Capture current positions before browser paints after commit & animate deltas
  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-flip-id]'));
    const nextRects = new Map<string, DOMRect>();
    for (const node of nodes) {
      const id = node.dataset.flipId;
      if (id) nextRects.set(id, node.getBoundingClientRect());
    }

    if (allowsMotion(intensity, 'minimal') && prevRectsRef.current.size > 0) {
      const duration = intensity === 'immersive' ? 460 : 340;
      for (const node of nodes) {
        const id = node.dataset.flipId;
        if (!id) continue;
        const prev = prevRectsRef.current.get(id);
        const next = nextRects.get(id);
        if (!next) continue;

        if (prev) {
          const dx = prev.left - next.left;
          const dy = prev.top - next.top;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
            node.animate(
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              { duration, easing: MOTION_EASING.fluid }
            );
          }
        } else {
          // Newly revealed card enters smoothly
          node.animate(
            [
              { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.97)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
            ],
            { duration: Math.round(duration * 0.9), easing: MOTION_EASING.snappy }
          );
        }
      }
    }

    prevRectsRef.current = nextRects;
  }, [depsKey, intensity]);

  return containerRef;
}

/**
 * Subtle magnetic cursor attraction for high-priority CTAs & floating controls.
 * Strictly disabled on touch/coarse pointers and when motion < balanced.
 */
export function useMagnetic(intensity: MotionIntensity, strength = 0.22) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !allowsMotion(intensity, 'balanced')) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const factor = intensity === 'immersive' ? strength * 1.25 : strength;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * factor;
      const dy = (e.clientY - (r.top + r.height / 2)) * factor;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };

    const onLeave = () => {
      el.style.transform = '';
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      el.style.transform = '';
    };
  }, [intensity, strength]);

  return ref;
}

/**
 * Light that follows the mouse over a card: a pointer handler that writes the position to
 * `--mx` / `--my` on the closest `target` around the pointer (default: the element that has the
 * handler). Reads the page's motion level from `<html data-motion>` at that moment, so a page
 * full of cards needs no listener of its own per card.
 */
export function useSpecularLight(target?: string) {
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const motion = document.documentElement.dataset.motion as MotionIntensity | undefined;
      if (e.pointerType !== 'mouse' || !motion || !allowsMotion(motion, 'balanced')) return;
      const el = target ? (e.target as Element).closest<HTMLElement>(target) : e.currentTarget;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      el.style.setProperty('--mx', `${x.toFixed(1)}%`);
      el.style.setProperty('--my', `${y.toFixed(1)}%`);
    },
    [target]
  );

  return onPointerMove;
}

/**
 * Page-wide motion, mounted once in the root layout:
 * - scroll progress (`--kamui-scroll-progress`), velocity (`--kamui-scroll-vel`) and
 *   direction (`data-scroll-dir`) on `<html>`
 * - section reveals: a `[data-reveal]` element still below the screen waits at the first frame
 *   of a paused animation (hidden) and plays when it scrolls in. One already on screen is never
 *   hidden, so the first view does not wait for this script.
 */
export function useGlobalMotionOrchestrator(intensity: MotionIntensity) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!allowsMotion(intensity, 'minimal') || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;

    let scrollFrame = 0;
    let settleFrame = 0;
    let stop: (() => void) | null = null;

    const start = () => {
      const seen = new WeakSet<Element>();
      const waiting = new Map<Element, Animation>();
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            waiting.get(entry.target)?.play();
            waiting.delete(entry.target);
            io.unobserve(entry.target);
          }
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
      );

      // An animation, not an attribute: React may still be hydrating a lazy section, and a
      // server-rendered node changed before that is a mismatch.
      const armReveals = () => {
        for (const el of document.querySelectorAll<HTMLElement>('[data-reveal]')) {
          if (seen.has(el)) continue;
          seen.add(el);
          if (el.getBoundingClientRect().top < window.innerHeight) continue;
          const cards = el.dataset.reveal === 'card' ? el.parentElement?.children : undefined;
          const place = cards ? Math.min(2, Array.prototype.indexOf.call(cards, el)) : 0;
          const show = el.animate(
            [
              { opacity: 0, transform: 'translate3d(0, 22px, 0) scale(0.985)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 600, delay: place * 65, easing: MOTION_EASING.fluid, fill: 'backwards' }
          );
          show.pause();
          waiting.set(el, show);
          io.observe(el);
        }
      };
      armReveals();

      // Sections that mount later (lazy home blocks, page changes).
      const mo = new MutationObserver(armReveals);
      mo.observe(document.body, { childList: true, subtree: true });

      let lastY = window.scrollY;
      let lastT = performance.now();
      const updateScroll = () => {
        scrollFrame = 0;
        const y = window.scrollY;
        const now = performance.now();
        const dy = y - lastY;
        const velocity = Math.max(-1.5, Math.min(1.5, dy / Math.max(16, now - lastT)));
        const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, y / maxScroll));

        root.style.setProperty('--kamui-scroll-progress', progress.toFixed(4));
        root.style.setProperty('--kamui-scroll-vel', velocity.toFixed(3));
        if (Math.abs(dy) > 2) root.dataset.scrollDir = dy > 0 ? 'down' : 'up';
        lastY = y;
        lastT = now;
      };
      const onScroll = () => {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
      };
      updateScroll();
      window.addEventListener('scroll', onScroll, { passive: true });

      stop = () => {
        io.disconnect();
        mo.disconnect();
        waiting.forEach((show) => show.cancel());
        window.removeEventListener('scroll', onScroll);
      };
    };

    // Attributes are written on server-rendered nodes, so wait until React has hydrated them.
    const settleTimer = window.setTimeout(() => {
      settleFrame = requestAnimationFrame(() => {
        settleFrame = requestAnimationFrame(start);
      });
    }, 450);

    return () => {
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(settleFrame);
      cancelAnimationFrame(scrollFrame);
      stop?.();
    };
  }, [intensity]);
}
