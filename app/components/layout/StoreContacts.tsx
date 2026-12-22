import type { ReactNode } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { Call02Icon, Mail01Icon } from '../icons';
import { SocialIcon } from './SocialLinks';
import {
  readStoreContacts,
  type KamuiFooterSettings,
  type StoreContactRow,
} from '../../lib/theme/kamuiFooterSettings';

const ICONS: Record<StoreContactRow['kind'], ReactNode> = {
  mobile: <Call02Icon aria-hidden="true" />,
  phone: <Call02Icon aria-hidden="true" />,
  email: <Mail01Icon aria-hidden="true" />,
  telegram: <SocialIcon network="telegram" />,
  support: <Mail01Icon aria-hidden="true" />,
};

/**
 * How to reach the store: a row per contact it has set, its support hours, the WhatsApp card and
 * the support note. The footer and the phone account sheet share it; each styles the rows its own
 * way (`06-kamui/footer.scss`, `04-components/mobile-account-sheet.scss`).
 */
export function StoreContacts({ fs }: { fs: KamuiFooterSettings }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const { whatsapp, rows } = readStoreContacts(store?.contacts, fs);

  const labels: Record<StoreContactRow['kind'], string> = {
    mobile: t('blocks.footer.mobile', 'Mobile'),
    phone: t('blocks.footer.phone', 'Phone'),
    email: t('blocks.footer.email', 'Email'),
    telegram: t('blocks.footer.telegram', 'Telegram'),
    support: t('kamui.contact.support_email'),
  };

  return (
    <div className="kamui-contacts">
      {(rows.length > 0 || fs.supportHours) && (
        <ul className="kamui-contacts__list">
          {rows.map((row) => (
            <li key={row.kind}>
              <a
                href={row.href}
                // mailto: and tel: open in place, Telegram is another site.
                {...(row.kind === 'telegram'
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
                className={`kamui-contacts__row${row.callOnly ? ' kamui-contacts__row--call' : ''}`}
              >
                <span className="kamui-contacts__icon">{ICONS[row.kind]}</span>
                <span className="kamui-contacts__label">
                  {row.callOnly ? t('kamui.contact.call') : labels[row.kind]}
                </span>
                <span className="kamui-contacts__value" dir="ltr">
                  {row.value}
                </span>
              </a>
            </li>
          ))}
          {fs.supportHours && (
            <li className="kamui-contacts__row" data-testid="kamui-support-hours">
              <span className="kamui-contacts__icon">
                <ClockIcon />
              </span>
              <span className="kamui-contacts__label">{t('kamui.contact.support_hours')}</span>
              <span className="kamui-contacts__value">{fs.supportHours}</span>
            </li>
          )}
        </ul>
      )}

      <a
        href={whatsapp.url}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="kamui-footer-whatsapp"
        className="kamui-footer-wa"
      >
        <span className="kamui-footer-wa__badge">
          <WhatsAppIcon />
        </span>
        <span className="kamui-footer-wa__text">
          <span className="kamui-footer-wa__label">
            {fs.whatsapp.label || t('kamui.contact.whatsapp')}
          </span>
          {whatsapp.display && (
            <span className="kamui-footer-wa__number" dir="ltr">
              {whatsapp.display}
            </span>
          )}
        </span>
      </a>

      {fs.supportNote && (
        <p className="kamui-contacts__note" data-testid="kamui-support-note">
          {fs.supportNote}
        </p>
      )}
    </div>
  );
}

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true">
      <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.98.58 3.83 1.57 5.39L2 22l4.78-1.56a9.95 9.95 0 0 0 5.25 1.49c5.51 0 9.98-4.47 9.98-9.98C22.01 6.47 17.54 2 12.03 2Zm0 18.18c-1.64 0-3.17-.49-4.45-1.33l-.32-.2-2.84.93.94-2.77-.21-.33a8.18 8.18 0 0 1-1.36-4.5c0-4.53 3.69-8.22 8.24-8.22 4.53 0 8.22 3.69 8.22 8.22 0 4.53-3.69 8.2-8.22 8.2Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06 0 1.21.88 2.39 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
    </svg>
  );
}
