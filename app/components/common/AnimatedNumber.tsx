import { useEffect, useRef, useState } from 'react';
import { allowsMotion } from '../../lib/motion/tokens';
import { useMotionIntensity } from '../../hooks/useMotionSystem';

export interface AnimatedNumberProps {
  value: number;
  locale?: string;
  duration?: number;
  className?: string;
}

/**
 * Smoothly interpolates numeric values (prices, discounts, quantities, filtered counts)
 * using an ease-out exponential curve. Immediately snaps when motion is off.
 */
export function AnimatedNumber({
  value,
  locale = 'ar-SA',
  duration = 360,
  className,
}: AnimatedNumberProps) {
  const intensity = useMotionIntensity();
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (!allowsMotion(intensity, 'minimal')) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const from = currentRef.current;
    const to = value;
    if (from === to) return;

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - rawT, 3);
      const next = Math.round(from + (to - from) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (rawT < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplay(to);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, intensity]);

  return <span className={className}>{display.toLocaleString(locale)}</span>;
}
