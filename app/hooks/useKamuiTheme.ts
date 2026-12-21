import { useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  applyThemeToDocument,
  getResolvedTheme,
  getServerThemeSnapshot,
  getThemeSnapshot,
  setMerchantDefaultTheme,
  setThemePreference,
  subscribeTheme,
  type KamuiResolvedTheme,
  type KamuiThemePreference,
} from '../lib/theme/kamuiTheme';

export interface UseKamuiThemeResult {
  preference: KamuiThemePreference;
  resolvedTheme: KamuiResolvedTheme;
  isDark: boolean;
  setPreference: (pref: KamuiThemePreference) => void;
  cycleTheme: () => void;
}

/**
 * React hook for the Kamui Store theme engine.
 *
 * Uses `useSyncExternalStore` with a stable `'light'` server snapshot to guarantee
 * zero SSR hydration mismatches while syncing live with `localStorage`, system
 * `prefers-color-scheme`, and the optional merchant `default_color_scheme` setting.
 */
export function useKamuiTheme(merchantDefault?: unknown): UseKamuiThemeResult {
  const snapshot = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    if (merchantDefault !== undefined) {
      setMerchantDefaultTheme(merchantDefault);
    } else {
      applyThemeToDocument();
    }
  }, [merchantDefault]);

  const setPreference = useCallback((pref: KamuiThemePreference) => {
    setThemePreference(pref);
  }, []);

  const cycleTheme = useCallback(() => {
    const next: KamuiThemePreference = getResolvedTheme() === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
  }, []);

  return {
    preference: snapshot.preference,
    resolvedTheme: snapshot.resolvedTheme,
    isDark: snapshot.resolvedTheme === 'dark',
    setPreference,
    cycleTheme,
  };
}
