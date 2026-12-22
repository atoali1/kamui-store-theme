import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { readFooterSettings } from '../../lib/theme/kamuiFooterSettings';
import type { SettingsRecord } from '../../lib/theme/settingsValue';
import { WhatsAppIcon } from '../layout/kamuiShellIcons';

/** The green "ask us on WhatsApp" strip under the buy buttons, with the footer's number. */
export function ProductWhatsAppHelp() {
  const { t, locale } = useTranslation();
  const { theme } = useTwilight();
  const { whatsapp } = readFooterSettings(theme.settings as SettingsRecord, locale);
  if (!whatsapp.url) return null;

  return (
    <div className="product-whatsapp">
      <p className="product-whatsapp__text">{t('kamui.product.whatsapp_text')}</p>
      <a
        className="product-whatsapp__link"
        href={whatsapp.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon />
        <span>
          {t('kamui.product.whatsapp_label')} <bdi dir="ltr">{whatsapp.display}</bdi>
        </span>
      </a>
    </div>
  );
}
