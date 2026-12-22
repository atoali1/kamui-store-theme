import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { SearchIcon, ShoppingBagIcon } from '../../icons';
import { KAMUI_LINKS } from '../../home/kamui/kamuiAssets';

/** The card shown in place of the products: nothing here, nothing found, or a failed request. */
export function CatalogMessage({
  kind,
  onOffers = false,
  onAction,
}: {
  kind: 'empty' | 'search' | 'filtered' | 'error';
  /** On the offers page itself, "browse offers" would lead nowhere. */
  onOffers?: boolean;
  /** Clears the filters (`filtered`) or tries again (`error`). */
  onAction?: () => void;
}) {
  const { t } = useTranslation();
  const prefix = kind === 'empty' || kind === 'error' ? kind : `${kind}_empty`;
  const Icon = kind === 'search' ? SearchIcon : ShoppingBagIcon;

  return (
    <div className="kamui-catalog-message" role={kind === 'error' ? 'alert' : 'status'}>
      <span className="kamui-catalog-message__icon">
        <Icon aria-hidden="true" />
      </span>
      <p className="kamui-catalog-message__title">{t(`kamui.listing.${prefix}_title`)}</p>
      <p className="kamui-catalog-message__text">{t(`kamui.listing.${prefix}_text`)}</p>
      <div className="kamui-catalog-message__actions">
        {onAction ? (
          <button type="button" className="kamui-listing__btn is-main" onClick={onAction}>
            {kind === 'error'
              ? t('kamui.listing.retry', 'Try again')
              : t('kamui.listing.clear_filters', 'Clear filters')}
          </button>
        ) : (
          <Link
            to={onOffers ? KAMUI_LINKS.exAll : KAMUI_LINKS.offers}
            className="kamui-listing__btn is-main"
          >
            {onOffers
              ? t('kamui.stage.ex_tiers', 'EX Accounts')
              : t('kamui.listing.browse_offers', 'Browse offers')}
          </Link>
        )}
        <Link to="/" className="kamui-listing__btn">
          {t('kamui.listing.home', 'Home page')}
        </Link>
      </div>
    </div>
  );
}
