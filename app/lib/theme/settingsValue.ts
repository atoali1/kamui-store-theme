/**
 * Readers for Theme Editor values (global `theme.settings` and home-block `data`).
 *
 * Salla delivers the same field in several shapes depending on where it was
 * saved (dashboard, local editor, an older theme version):
 * - dropdowns: `'value'`, `{ value }`, `[{ value }]`, `[{ value }, …]` (multichoice);
 * - multilanguage text: `'text'` or `{ ar: 'نص', en: 'text' }`;
 * - numbers: `12` or `'12'`;
 * - switches: `true`/`false`, sometimes `'1'`/`'0'`.
 *
 * Every reader takes the raw value plus a fallback, and returns the fallback
 * for anything empty or invalid, so an unset field always means "keep the
 * theme's built-in default".
 */

export type SettingsRecord = Record<string, unknown> | null | undefined;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/** The scalar behind a dropdown / picker value (first item for a list). */
export function scalarValue(raw: unknown): string {
  if (Array.isArray(raw)) return raw.length ? scalarValue(raw[0]) : '';
  if (isRecord(raw)) {
    const inner = raw.value ?? raw.key ?? raw.id ?? raw.url;
    return inner === undefined || inner === null ? '' : scalarValue(inner);
  }
  if (raw === null || raw === undefined) return '';
  return String(raw).trim();
}

/** A plain or multilanguage text value; `{ ar, en }` resolves to the current locale. */
export function readText(raw: unknown, fallback = '', locale?: string): string {
  if (isRecord(raw)) {
    const lang = locale === 'en' ? 'en' : 'ar';
    const other = lang === 'en' ? 'ar' : 'en';
    // An empty translation falls back to the other language before the default.
    for (const key of [lang, other]) {
      const picked = raw[key];
      if (typeof picked === 'string' && picked.trim()) return picked.trim();
    }
    return fallback;
  }
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
}

/** A switch. `undefined`/`null` → fallback, so default-on switches stay on until turned off. */
export function readBool(raw: unknown, fallback: boolean): boolean {
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (typeof raw === 'boolean') return raw;
  if (raw === 1 || raw === '1' || raw === 'true') return true;
  if (raw === 0 || raw === '0' || raw === 'false') return false;
  return fallback;
}

/** A number, clamped to `[min, max]`. Empty or non-numeric → fallback. */
export function readNumber(raw: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const value = typeof raw === 'number' ? raw : Number(scalarValue(raw));
  if (scalarValue(raw) === '' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** A dropdown limited to `allowed`. Anything else → fallback. */
export function readChoice<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  const value = scalarValue(raw);
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNC = /^(?:rgb|rgba|hsl|hsla)\(\s*[\d.%\s,/]+\)$/i;

/** A colour picker value, accepted only when it is a safe CSS colour literal. */
export function readColor(raw: unknown, fallback = ''): string {
  const value = scalarValue(raw);
  return HEX.test(value) || FUNC.test(value) ? value : fallback;
}

/**
 * An image or link field. Accepts absolute http(s) URLs, protocol-relative CDN
 * URLs and site-relative paths; rejects `javascript:` and other schemes.
 */
export function readUrl(raw: unknown, fallback = ''): string {
  const value = scalarValue(raw);
  if (!value) return fallback;
  if (/^(?:https?:)?\/\//i.test(value) || value.startsWith('/') || value.startsWith('#')) {
    return value;
  }
  if (/^(?:mailto|tel):/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return fallback;
  return value.startsWith('?') ? value : `/${value}`;
}

/** Ids from a source picker (`products`, `categories`) in any of its shapes. */
export function readIds(raw: unknown): number[] {
  if (isRecord(raw) && 'source_value' in raw) return readIds(raw.source_value);
  const list = Array.isArray(raw) ? raw : raw === null || raw === undefined || raw === '' ? [] : [raw];
  return list
    .map((x) => Number(scalarValue(x)))
    .filter((id) => Number.isFinite(id) && id > 0);
}

/** Collection items as plain objects, with any `collection.` id prefix removed from keys. */
export function readCollection<T extends Record<string, unknown>>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).map((item) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(item)) {
      const dot = key.lastIndexOf('.');
      out[dot >= 0 ? key.slice(dot + 1) : key] = value;
    }
    return out as T;
  });
}

/** Reads `settings[id]` with any reader above. */
export function getSetting(settings: SettingsRecord, id: string): unknown {
  return isRecord(settings) ? settings[id] : undefined;
}
