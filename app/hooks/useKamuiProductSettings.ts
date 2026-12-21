import { useMemo } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import {
  readKamuiProductSettings,
  type KamuiProductSettings,
} from '../lib/theme/kamuiProductSettings';
import type { SettingsRecord } from '../lib/theme/settingsValue';

/**
 * The store's theme settings, or `undefined` outside a `TwilightProvider`
 * (`useTwilight` throws there). `useContext` runs on every render either way, so
 * the hook order never changes. Lets the product card render with the built-in
 * defaults wherever it is mounted without the provider (isolated tests).
 */
function useThemeSettingsSafe(): SettingsRecord {
  try {
    return useTwilight().theme?.settings as SettingsRecord;
  } catch {
    return undefined;
  }
}

/**
 * Product card, listing and product page settings from the Theme Editor
 * (`lib/theme/kamuiProductSettings.ts`). Re-reads live as the merchant edits.
 */
export function useKamuiProductSettings(): KamuiProductSettings {
  const settings = useThemeSettingsSafe();
  const { locale } = useTranslation() as { locale?: string };
  return useMemo(() => readKamuiProductSettings(settings, locale), [settings, locale]);
}
