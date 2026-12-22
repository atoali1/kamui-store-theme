import { useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { CloseIcon } from '../icons';
import { openStoreSwitcher } from '../../lib/storeSwitchers';
import { KAMUI_ANNOUNCEMENT_STORAGE_KEY } from '../../lib/theme/kamuiTheme';
import { readKamuiAnnouncementSettings } from './kamuiHeaderSettings';
import { WhatsAppIcon } from './kamuiShellIcons';

/** Language and currency of the page; opens Salla's own window. Phones have it in the menu. */
function LocaleButton() {
  const { t, languageName } = useTranslation();
  const { store, currency } = useTwilight();
  const settings = store?.settings;
  if (!settings?.is_multilingual && !settings?.currencies_enabled) return null;

  const language = languageName || 'العربية';
  const code = currency?.code || 'SAR';
  const riyalSign = !!settings.use_sar_symbol && code === 'SAR';

  return (
    <button
      type="button"
      className="kamui-announcement__locale"
      aria-haspopup="dialog"
      aria-label={`${t('kamui.header.language_currency', 'اللغة والعملة')}: ${language} ${code}`}
      onClick={() => openStoreSwitcher(settings.is_multilingual ? 'language' : 'currency')}
    >
      <span>{language}</span>
      <span className="kamui-announcement__locale-line" aria-hidden="true" />
      {riyalSign ? (
        <i className="sicon-sar" aria-hidden="true" />
      ) : (
        <span>{currency?.symbol || code}</span>
      )}
    </button>
  );
}

/**
 * Slim crimson bar above the header: language and currency, one announcement link, close.
 * Theme Editor (group "header"): `announcement_enabled`, `announcement_text`,
 * `announcement_url`, `announcement_bg_color`, `announcement_text_color`,
 * `announcement_dismissible`, `announcement_mobile_visible`.
 */
export function KamuiAnnouncementBar() {
  const { theme } = useTwilight();
  const { t, locale } = useTranslation();
  const { enabled, text, url, dismissible, attrs, style } = readKamuiAnnouncementSettings(
    theme?.settings,
    t('kamui.header.announcement_text', 'لمزيد من طرق الدفع، تواصل معنا عبر واتساب'),
    locale
  );
  const [dismissed, setDismissed] = useState(false);

  // The server can't know the bar was closed earlier in this visit. The head script already
  // hides it by then (`data-kamui-announce`), so removing it here moves nothing on the page.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(KAMUI_ANNOUNCEMENT_STORAGE_KEY) === '1') setDismissed(true);
    } catch {
      // Storage can be blocked; the bar just stays.
    }
  }, []);

  if (!enabled || (dismissible && dismissed)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(KAMUI_ANNOUNCEMENT_STORAGE_KEY, '1');
    } catch {
      // Storage can be blocked; the bar comes back on the next page load.
    }
  };

  const external = /^(?:https?:)?\/\//i.test(url);
  const whatsapp = /(?:wa\.me|whatsapp\.com)\//i.test(url);
  const content = (
    <>
      {whatsapp && (
        <span className="kamui-announcement__badge" aria-hidden="true">
          <WhatsAppIcon />
        </span>
      )}
      <span className="kamui-announcement__text">{text}</span>
      <span className="kamui-announcement__arrow" aria-hidden="true">
        ←
      </span>
    </>
  );

  return (
    <div
      className={`kamui-announcement${dismissible ? ' kamui-announcement--dismissible' : ''}`}
      role="region"
      aria-label={t('kamui.header.announcement', 'إعلان المتجر')}
      style={style}
      {...attrs}
    >
      <div className="kamui-announcement__inner">
        <LocaleButton />

        {external ? (
          <a
            className="kamui-announcement__link"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {content}
          </a>
        ) : (
          <Link to={url} className="kamui-announcement__link">
            {content}
          </Link>
        )}

        {dismissible && (
          <button
            type="button"
            className="kamui-announcement__close"
            aria-label={t('kamui.header.announcement_close', 'إغلاق الشريط')}
            onClick={dismiss}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
