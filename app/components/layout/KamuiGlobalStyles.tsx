import { useMemo } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useDocumentClass } from '@salla.sa/twilight-theme-engine/hooks/useDocumentClass';
import {
  buildKamuiGlobalCss,
  kamuiGlobalHtmlAttributes,
  resolveKamuiGlobalSettings,
} from '../../lib/theme/kamuiGlobalSettings';

/**
 * Applies the global Theme Editor settings (colours, background, type scale,
 * radius, shadows, content width, spacing, motion toggles, favicon) to the
 * whole storefront. Rendered once by `ThemeLayout`, server-side too, so the
 * first paint already uses the merchant's values.
 *
 * Nothing is emitted for settings left at their default, so an unconfigured
 * store keeps the original Kamui design exactly.
 */
export function KamuiGlobalStyles() {
  const { theme } = useTwilight();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const resolved = useMemo(() => resolveKamuiGlobalSettings(settings), [settings]);
  const css = useMemo(() => buildKamuiGlobalCss(resolved), [resolved]);
  const htmlAttrs = useMemo(() => kamuiGlobalHtmlAttributes(resolved), [resolved]);

  useDocumentClass({ html: htmlAttrs });

  return (
    <>
      {css && (
        <style data-kamui-settings="" dangerouslySetInnerHTML={{ __html: css }} />
      )}
      {resolved.favicon && <link rel="icon" href={resolved.favicon} />}
    </>
  );
}
