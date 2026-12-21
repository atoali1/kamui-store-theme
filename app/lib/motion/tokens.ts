export type MotionIntensity = 'off' | 'minimal' | 'balanced' | 'immersive';

export const MOTION_EASING = {
  fluid: 'cubic-bezier(0.22, 1, 0.36, 1)',
  snappy: 'cubic-bezier(0.16, 1, 0.3, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  morph: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export const MOTION_DURATION = {
  micro: 180,
  fast: 260,
  normal: 380,
  fluid: 520,
  flight: 680,
} as const;

export const MOTION_INTENSITY_RANK: Record<MotionIntensity, number> = {
  off: 0,
  minimal: 1,
  balanced: 2,
  immersive: 3,
};

/** Parse Salla theme setting (`string` or `[{ value }]`) into a MotionIntensity. */
export function parseMotionSetting(raw: unknown): MotionIntensity {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const val = typeof first === 'string' ? first : (first as { value?: string } | undefined)?.value;
  if (val === 'off' || val === 'minimal' || val === 'balanced' || val === 'immersive') {
    return val;
  }
  return 'balanced';
}

/** Detect constrained hardware so animations gracefully simplify without dropping frames. */
export function isLowPowerDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  return cores <= 2 || mem <= 2;
}

/** Resolve effective motion intensity honoring `prefers-reduced-motion` and hardware capability. */
export function resolveMotionIntensity(configured: MotionIntensity): MotionIntensity {
  if (typeof window === 'undefined') return configured;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'off';
  }
  if (configured === 'off') return 'off';
  if (isLowPowerDevice() && MOTION_INTENSITY_RANK[configured] > 1) {
    return 'minimal';
  }
  return configured;
}

/** True when the effective intensity meets or exceeds the required tier. */
export function allowsMotion(effective: MotionIntensity, required: MotionIntensity): boolean {
  return MOTION_INTENSITY_RANK[effective] >= MOTION_INTENSITY_RANK[required];
}

/**
 * Wraps a DOM/navigation update in the native View Transition API when supported
 * and motion is enabled. Never delays execution or throws on unsupported browsers.
 */
export function runViewTransition(
  effective: MotionIntensity,
  callback: () => void
): void {
  const doc = typeof document !== 'undefined'
    ? (document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      })
    : null;

  if (doc?.startViewTransition && allowsMotion(effective, 'minimal')) {
    try {
      doc.startViewTransition(callback);
      return;
    } catch {
      /* fall back cleanly */
    }
  }
  callback();
}
