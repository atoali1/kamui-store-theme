import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/**
 * Where to go from the not-found page: home or the offers, in the visitor's language.
 * It fills the engine page's `notfound:content` slot (`app/hooks/index.tsx`), and
 * `pages.scss` then hides the engine's own home link, which reloads the page and
 * always opens the store's default language.
 */
export function NotFoundActions() {
  const { t } = useTranslation();

  return (
    <div className="kamui-not-found">
      <Link to="/" className="kamui-not-found__link kamui-not-found__link--primary">
        {t('kamui.not_found.home')}
      </Link>
      <Link to="/offers" className="kamui-not-found__link">
        {t('kamui.not_found.offers')}
      </Link>
    </div>
  );
}
