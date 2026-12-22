import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { KAMUI_STORE_CONTACT } from '../home/kamui/kamuiAssets';

/** "Before you buy" notes at the end of the product card (`kamui_pdp_show_instructions`). */
export function KamuiPurchaseInstructions() {
  const { t } = useTranslation();

  return (
    <section className="kamui-instructions" aria-labelledby="kamui-instructions-title">
      <h2 id="kamui-instructions-title">{t('kamui.purchase.title')}</h2>
      <ul>
        <li>
          <strong>{t('kamui.purchase.os_title')}</strong> {t('kamui.purchase.os_text')}
        </li>
        <li>
          <strong>{t('kamui.purchase.transfer_title')}</strong> {t('kamui.purchase.transfer_text')}
        </li>
        <li>
          <strong>{t('kamui.purchase.support_title')}</strong> {t('kamui.purchase.support_text')}{' '}
          <a href={KAMUI_STORE_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
            {t('kamui.purchase.whatsapp')}{' '}
            <bdi dir="ltr">{KAMUI_STORE_CONTACT.whatsappDisplay}</bdi>
          </a>
          .
        </li>
      </ul>
    </section>
  );
}
