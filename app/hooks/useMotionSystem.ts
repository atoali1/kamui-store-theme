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
 * Interactive specular lighting: updates `--mx` and `--my` CSS coordinates on pointer move
 * for subtle pearl-silver / crimson surface reflections. Fine pointers only.
 */
export function useSpecularLight(intensity: MotionIntensity) {
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' || !allowsMotion(intensity, 'balanced')) return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      el.style.setProperty('--mx', `${x.toFixed(1)}%`);
      el.style.setProperty('--my', `${y.toFixed(1)}%`);
    },
    [intensity]
  );

  return onPointerMove;
}

/**
 * Global intelligent scroll engine:
 * - Tracks normalized scroll progress (`--kamui-scroll-progress`) for dynamic ambient gradients
 * - Tracks smoothed scroll velocity (`--kamui-scroll-vel`) and direction (`data-scroll-dir`)
 * - Updates multi-layer parallax (`[data-parallax]`) ONLY for elements currently in the viewport
 * - Runs choreographed progressive reveals (`[data-reveal]`) via one shared IntersectionObserver
 */
export function useGlobalMotionOrchestrator(intensity: MotionIntensity) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;

    let cancelled = false;
    let rafOuter = 0;
    let rafInner = 0;
    let scrollRafId = 0;
    let io: IntersectionObserver | null = null;
    let mo: MutationObserver | null = null;
    let scrollHandler: (() => void) | null = null;

    const init = () => {
      if (cancelled) return;

      // 1. Progressive section reveals via single IntersectionObserver
      const observeReveals = () => {
        const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
        if (!allowsMotion(intensity, 'minimal') || !('IntersectionObserver' in window)) {
          for (const el of revealEls) el.dataset.revealed = 'true';
          return;
        }
        if (!io) {
          io = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  (entry.target as HTMLElement).dataset.revealed = 'true';
                  io?.unobserve(entry.target);
                }
              }
            },
            { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
          );
        }
        for (const el of revealEls) {
          if (el.dataset.revealed !== 'true') io.observe(el);
        }
      };

      observeReveals();

      if (!allowsMotion(intensity, 'minimal') || !('IntersectionObserver' in window)) {
        return;
      }

      // Re-scan newly mounted route sections lightly via MutationObserver
      mo = new MutationObserver(() => {
        document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed="true"])').forEach((el) => {
          io?.observe(el);
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });

      // 2. Passive RAF-throttled scroll velocity + multi-layer parallax (visible items only)
      let lastY = window.scrollY;
      let lastT = performance.now();

      const updateScroll = () => {
        scrollRafId = 0;
        if (cancelled) return;
        const y = window.scrollY;
        const now = performance.now();
        const dt = Math.max(16, now - lastT);
        const dy = y - lastY;
        const vel = Math.max(-1.5, Math.min(1.5, dy / dt));

        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, y / maxScroll));

        root.style.setProperty('--kamui-scroll-progress', progress.toFixed(4));
        root.style.setProperty('--kamui-scroll-vel', vel.toFixed(3));
        if (Math.abs(dy) > 2) {
          root.dataset.scrollDir = dy > 0 ? 'down' : 'up';
        }

        if (allowsMotion(intensity, 'balanced')) {
          const vh = window.innerHeight;
          const mult = intensity === 'immersive' ? 1.35 : 1;
          document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.bottom < -80 || r.top > vh + 80) return; // off-screen skip!
            const speed = Number(el.dataset.parallax) || 18;
            const centerOffset = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5
            const shift = Math.max(-36, Math.min(36, centerOffset * speed * mult));
            el.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
          });
        }

        lastY = y;
        lastT = now;
      };

      scrollHandler = () => {
        if (!scrollRafId) scrollRafId = requestAnimationFrame(updateScroll);
      };

      updateScroll();
      window.addEventListener('scroll', scrollHandler, { passive: true });
    };

    // Defer initial DOM observation and inline CSS custom property writes until
    // React + TanStack Start finish streaming and hydrating <Suspense> subtrees.
    let settleTimer = 0;
    settleTimer = window.setTimeout(() => {
      rafOuter = requestAnimationFrame(() => {
        rafOuter = 0;
        rafInner = requestAnimationFrame(() => {
          rafInner = 0;
          init();
        });
      });
    }, 450);

    return () => {
      cancelled = true;
      if (settleTimer) window.clearTimeout(settleTimer);
      if (rafOuter) cancelAnimationFrame(rafOuter);
      if (rafInner) cancelAnimationFrame(rafInner);
      if (scrollRafId) cancelAnimationFrame(scrollRafId);
      io?.disconnect();
      mo?.disconnect();
      if (scrollHandler) window.removeEventListener('scroll', scrollHandler);
    };
  }, [intensity]);
}
