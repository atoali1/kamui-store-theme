/**
 * Kamui Store — Centralized Theme Engine (Pearl Light & Obsidian Crimson Dark).
 *
 * Manages theme preference persistence (`light` | `dark` | `system`), system
 * color-scheme synchronization, merchant default fallback, and DOM attribute
 * updates without SSR hydration mismatches.
 */

export type KamuiThemePreference = 'light' | 'dark' | 'system';
export type KamuiResolvedTheme = 'light' | 'dark';

export interface KamuiThemeSnapshot {
  preference: KamuiThemePreference;
  resolvedTheme: KamuiResolvedTheme;
}

export const KAMUI_THEME_STORAGE_KEY = 'kamui_theme_mode';

const VALID_PREFERENCES: readonly KamuiThemePreference[] = ['light', 'dark', 'system'];

/** Session flag of a closed announcement bar (`KamuiAnnouncementBar`). */
export const KAMUI_ANNOUNCEMENT_STORAGE_KEY = 'kamui_announcement_dismissed';

/**
 * Tiny minified IIFE for `<head>` in `app/routes/__root.tsx`.
 * Applies `data-kamui-theme`, `data-kamui-theme-pref`, and `color-scheme`
 * synchronously before first paint for zero flash of wrong theme, and
 * `data-kamui-announce="off"` when the visitor closed the announcement bar
 * earlier in this visit, so the page doesn't jump when React removes it.
 */
export const KAMUI_THEME_INIT_SCRIPT = `(function(){try{var k='${KAMUI_THEME_STORAGE_KEY}',s=localStorage.getItem(k),p=(s==='light'||s==='dark'||s==='system')?s:'light',r=p==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p,e=document.documentElement;e.dataset.kamuiTheme=r;e.dataset.kamuiThemePref=p;e.style.colorScheme=r;}catch(x){var d=document.documentElement;d.dataset.kamuiTheme='light';d.dataset.kamuiThemePref='light';d.style.colorScheme='light';}try{if(sessionStorage.getItem('${KAMUI_ANNOUNCEMENT_STORAGE_KEY}')==='1')document.documentElement.dataset.kamuiAnnounce='off';}catch(x){}})();`;

const SERVER_SNAPSHOT: KamuiThemeSnapshot = Object.freeze({
  preference: 'light',
  resolvedTheme: 'light',
});

let merchantDefaultPreference: KamuiThemePreference = 'light';
let cachedSnapshot: KamuiThemeSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();
let detachGlobalListeners: (() => void) | null = null;

function isValidPreference(value: unknown): value is KamuiThemePreference {
  return typeof value === 'string' && (VALID_PREFERENCES as readonly string[]).includes(value);
}

/**
 * Normalizes Salla `twilight.json` dropdown values (`'dark'`, `[{ value: 'dark' }]`,
 * or `{ value: 'dark' }`) into a validated preference or `null`.
 */
export function parseThemePreference(raw: unknown): KamuiThemePreference | null {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const value =
    typeof first === 'string' ? first : (first as { value?: unknown } | undefined)?.value;
  return isValidPreference(value) ? value : null;
}

function readStoredPreference(): KamuiThemePreference | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KAMUI_THEME_STORAGE_KEY);
    return isValidPreference(raw) ? raw : null;
  } catch {
    return null;
  }
}

function getSystemResolvedTheme(): KamuiResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(pref: KamuiThemePreference): KamuiResolvedTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  return getSystemResolvedTheme();
}

export function getThemePreference(): KamuiThemePreference {
  if (typeof window === 'undefined') return 'light';
  return readStoredPreference() ?? merchantDefaultPreference;
}

export function getResolvedTheme(): KamuiResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return resolveTheme(getThemePreference());
}

/**
 * Applies the resolved theme and preference to `document.documentElement`,
 * updating `data-kamui-theme`, `data-kamui-theme-pref`, and native `color-scheme`.
 */
export function applyThemeToDocument(pref?: KamuiThemePreference): KamuiResolvedTheme {
  const effectivePref = pref ?? getThemePreference();
  const resolved = resolveTheme(effectivePref);

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.kamuiTheme = resolved;
    root.dataset.kamuiThemePref = effectivePref;
    root.style.colorScheme = resolved;
  }

  return resolved;
}

function syncSnapshotAndNotify(): void {
  const nextPref = getThemePreference();
  const nextResolved = resolveTheme(nextPref);

  if (
    cachedSnapshot.preference !== nextPref ||
    cachedSnapshot.resolvedTheme !== nextResolved
  ) {
    cachedSnapshot = Object.freeze({
      preference: nextPref,
      resolvedTheme: nextResolved,
    });
  }

  for (const listener of listeners) {
    listener();
  }
}

/**
 * Updates the merchant default color scheme (from `twilight.json` `default_color_scheme`).
 * Only affects the active theme when the visitor has not stored an explicit preference.
 */
export function setMerchantDefaultTheme(raw: unknown): void {
  const parsed = parseThemePreference(raw) ?? 'light';
  const changed = merchantDefaultPreference !== parsed;
  merchantDefaultPreference = parsed;

  if (typeof window === 'undefined') return;
  applyThemeToDocument();
  if (changed && readStoredPreference() === null) {
    syncSnapshotAndNotify();
  }
}

export function setThemePreference(pref: KamuiThemePreference): void {
  if (!isValidPreference(pref)) return;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KAMUI_THEME_STORAGE_KEY, pref);
    } catch {
      // Ignore storage quota or private-browsing errors and still update DOM/state.
    }
  }

  applyThemeToDocument(pref);
  syncSnapshotAndNotify();
}

export function getThemeSnapshot(): KamuiThemeSnapshot {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  const nextPref = getThemePreference();
  const nextResolved = resolveTheme(nextPref);
  if (
    cachedSnapshot.preference !== nextPref ||
    cachedSnapshot.resolvedTheme !== nextResolved
  ) {
    cachedSnapshot = Object.freeze({
      preference: nextPref,
      resolvedTheme: nextResolved,
    });
  }
  return cachedSnapshot;
}

export function getServerThemeSnapshot(): KamuiThemeSnapshot {
  return SERVER_SNAPSHOT;
}

function attachGlobalListeners(): void {
  if (typeof window === 'undefined' || detachGlobalListeners) return;

  const cleanups: Array<() => void> = [];

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      if (getThemePreference() === 'system') {
        applyThemeToDocument('system');
        syncSnapshotAndNotify();
      }
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMediaChange);
      cleanups.push(() => mq.removeEventListener('change', onMediaChange));
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onMediaChange);
      cleanups.push(() => mq.removeListener(onMediaChange));
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== KAMUI_THEME_STORAGE_KEY) return;
    applyThemeToDocument();
    syncSnapshotAndNotify();
  };
  window.addEventListener('storage', onStorage);
  cleanups.push(() => window.removeEventListener('storage', onStorage));

  detachGlobalListeners = () => {
    for (const fn of cleanups) fn();
    detachGlobalListeners = null;
  };
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  attachGlobalListeners();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detachGlobalListeners) {
      detachGlobalListeners();
    }
  };
}
