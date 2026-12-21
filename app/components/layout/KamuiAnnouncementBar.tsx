import { useEffect, useState } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { CloseIcon } from '../icons';
import { readBool, readText, readUrl } from '../../lib/theme/settingsValue';
import { readKamuiAnnouncementSettings } from './kamuiHeaderSettings';

const DISMISS_STORAGE_KEY = 'kamui_announcement_dismissed';
const DEFAULT_TEXT = 'لمزيد من طرق الدفع، تواصل معنا عبر واتساب';
const DEFAULT_URL = 'https://wa.me/966560569948';

function WhatsAppIcon() {
  return (
    <svg
      className="kamui-announcement__wa-icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.98.58 3.83 1.57 5.39L2 22l4.78-1.56a9.95 9.95 0 0 0 5.25 1.49c5.51 0 9.98-4.47 9.98-9.98C22.01 6.47 17.54 2 12.03 2Zm0 18.18c-1.64 0-3.17-.49-4.45-1.33l-.32-.2-2.84.93.94-2.77-.21-.33a8.18 8.18 0 0 1-1.36-4.5c0-4.53 3.69-8.22 8.24-8.22 4.53 0 8.22 3.69 8.22 8.22 0 4.53-3.69 8.2-8.22 8.2Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06 0 1.21.88 2.39 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
    </svg>
  );
}

/**
 * Slim crimson announcement bar displayed above the floating Kamui header.
 * Theme Editor (group "header"): `announcement_enabled`, `announcement_text`,
 * `announcement_url`, `announcement_bg_color`, `announcement_text_color`,
 * `announcement_dismissible`, `announcement_mobile_visible`.
 */
export function KamuiAnnouncementBar() {
  const { theme } = useTwilight();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const enabled = readBool(settings?.announcement_enabled, true);
  const text = readText(settings?.announcement_text, DEFAULT_TEXT);
  const url = readUrl(settings?.announcement_url, DEFAULT_URL);
  const { dismissible, attrs, style } = readKamuiAnnouncementSettings(settings);
  const external = /^(?:https?:)?\/\//i.test(url);

  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1') {
        setDismissed(true);
      }
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, []);

  if (!enabled || (dismissible && dismissed)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  };

  return (
    <div
      className="kamui-announcement"
      role="region"
      aria-label="إعلان المتجر"
      style={style}
      {...attrs}
    >
      <div className="kamui-announcement__inner">
        <a
          className="kamui-announcement__link"
          href={url}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          <span className="kamui-announcement__badge" aria-hidden="true">
            <WhatsAppIcon />
          </span>
          <span className="kamui-announcement__text">{text}</span>
          <span className="kamui-announcement__arrow" aria-hidden="true">
            ←
          </span>
        </a>

        {dismissible && (
          <button
            type="button"
            className="kamui-announcement__close"
            aria-label="إغلاق الشريط"
            onClick={handleDismiss}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
