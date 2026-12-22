/** Salla's dates without a time zone are in Saudi time. */
const KSA = '+03:00';
const KSA_MS = 3 * 60 * 60 * 1000;

/**
 * When a product's discount ends (`discount_ends`), in milliseconds; null when it has no end or
 * the value isn't a date. Takes a timestamp, `YYYY-MM-DD` (the end of that day),
 * `YYYY-MM-DD HH:mm:ss`, an ISO date, or `{ date }` around any of them.
 */
export function offerEnd(value: unknown): number | null {
  if (value && typeof value === 'object') return offerEnd((value as { date?: unknown }).date);
  const text = String(value ?? '').trim();
  if (/^\d+(?:\.\d+)?$/.test(text)) {
    const time = Number(text);
    if (time <= 0) return null;
    // Under twelve digits it counts seconds.
    return time < 1e11 ? time * 1000 : time;
  }
  const local = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2})?)(?:\.\d+)?)?$/.exec(text);
  const time = Date.parse(local ? `${local[1]}T${local[2] ?? '23:59:59'}${KSA}` : text);
  return Number.isNaN(time) ? null : time;
}

/** A moment as `YYYY-MM-DD HH:mm:ss` in Saudi time, the form `SallaCountDown` reads. */
export function ksaDateText(time: number): string {
  return new Date(time + KSA_MS).toISOString().slice(0, 19).replace('T', ' ');
}
