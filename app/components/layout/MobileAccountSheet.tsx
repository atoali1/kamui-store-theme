import { useEffect, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { Pulse } from '@salla.sa/twilight-components-react/skeletons';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { StoreContacts } from './StoreContacts';
import { BottomSheet } from '../common';
import { useCloseOnDesktop } from '../../hooks/useCloseOnDesktop';
import { useFooterMenu } from '../../hooks/useFooterMenu';
import { ROWS_IN_DELAY_MS, useStaggeredRows } from '../../hooks/useStaggeredRows';
import {
  ArrowLeftIcon,
  LanguagesIcon,
  MapPinIcon,
  Money01Icon,
  RightToLeftListBulletIcon,
  UserIcon,
} from '../icons';
import { openStoreSwitcher, type StoreSwitcher } from '../../lib/storeSwitchers';
import { readFooterSettings } from '../../lib/theme/kamuiFooterSettings';

interface MobileAccountSheetProps {
  open: boolean;
  onClose: () => void;
  /** The sheet's own "Important links" row opens a second, full-screen sheet for it. */
  onOpenImportantLinks: () => void;
}

/** Close the sheet, then open the Salla login modal over the page. */
function openLogin(onClose: () => void) {
  onClose();
  window.salla?.event?.dispatch('login::open');
}

/** Close the sheet, then open the switcher (the web modal, or the app's own sheet). */
function openSwitcher(switcher: StoreSwitcher, onClose: () => void) {
  onClose();
  openStoreSwitcher(switcher);
}

interface ListRowProps {
  icon: ReactNode;
  label: ReactNode;
  value?: string;
  testId?: string;
}

/** One settings row: leading icon, label (+ optional muted value), trailing chevron. */
function ListButton({
  icon,
  label,
  value,
  testId,
  onClick,
}: ListRowProps & { onClick: () => void }) {
  return (
    <button
      type="button"
      className="account-sheet__list-item"
      data-testid={testId}
      onClick={onClick}
    >
      <span className="account-sheet__list-icon">{icon}</span>
      <span className="account-sheet__list-label">{label}</span>
      {value && <span className="account-sheet__list-value">{value}</span>}
      <ArrowLeftIcon className="account-sheet__list-chevron" aria-hidden="true" />
    </button>
  );
}

/**
 * The logged-in customer's links: `<salla-user-menu inline>`, the same items
 * as the desktop header's dropdown (orders, notifications, pending orders,
 * wishlist, wallet, loyalty, profile, logout). Each is gated on store features
 * inside the component, with no equivalent check exposed to theme code, so the
 * component renders the rows rather than a hand-built list.
 */
function UserMenuCard({ open }: { open: boolean }) {
  // Its rows render asynchronously, so they get their own staggered entrance.
  const rowsIn = useStaggeredRows(
    open,
    '.account-sheet__user-menu',
    '.account-sheet__user-menu .s-user-menu-dropdown-item'
  );

  // One parent for both: the wrapper wraps the element in its own hydration
  // `<div>`, so the placeholder is never the menu's sibling.
  return (
    <div className="account-sheet__user-menu-card">
      <SallaUserMenu
        inline
        className={`account-sheet__user-menu${rowsIn ? ' is-in' : ''}`}
        suppressHydrationWarning
      />
      <UserMenuPlaceholder />
    </div>
  );
}

/**
 * The customer's links card's box while `<salla-user-menu>` waits for the SDK
 * and its translations before drawing a row: the same card and rows, with a
 * `Pulse` for each icon and title, so the settings and contacts below it don't
 * jump down when the rows arrive. Hidden by CSS once a row exists.
 *
 * Its row count is the component's own: six it always lists (notifications,
 * orders, pending orders, wishlist, profile, logout), plus wallet, loyalty
 * points and account settings under the same conditions it checks.
 */
function UserMenuPlaceholder() {
  const [rowCount] = useState(() => {
    if (typeof window === 'undefined') return 6;
    const features = (window.salla?.config?.get('store.features') as string[] | undefined) ?? [];
    const canAccessWallet = (window as Window & { can_access_wallet?: boolean }).can_access_wallet;
    return (
      6 +
      (canAccessWallet ? 1 : 0) +
      (features.includes('loyalty-system') ? 1 : 0) +
      (features.includes('salla-account') ? 1 : 0)
    );
  });

  return (
    <ul className="account-sheet__user-menu-placeholder" aria-hidden="true">
      {Array.from({ length: rowCount }, (_, i) => (
        <li key={i} className="account-sheet__user-menu-placeholder-row">
          <Pulse className="h-6 w-6 shrink-0 rounded-full" />
          <Pulse className="h-4 w-28" />
        </li>
      ))}
    </ul>
  );
}

/** A guest's first card, in place of the customer's links: a prompt and a login button. */
function LoginCard({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="account-sheet__login-card">
      <span className="account-sheet__login-icon">
        <UserIcon aria-hidden="true" />
      </span>
      <p className="account-sheet__login-title">
        {t('blocks.header.login_to_your_account', 'Log in to your store account')}
      </p>
      <button
        type="button"
        className="account-sheet__login"
        data-testid="account-sheet-login"
        onClick={() => openLogin(onClose)}
      >
        {t('blocks.header.login', 'Login')}
      </button>
    </div>
  );
}

/**
 * Settings card: language, currency, branch, important links. Each of language / currency / branch shows only
 * when the store actually has that feature -- same condition
 * {@link HeaderNav}'s own footer triggers use, so the two never disagree
 * about what the store supports. No row to show: no card.
 */
function SettingsList({
  onClose,
  onOpenImportantLinks,
  showImportantLinks,
}: {
  onClose: () => void;
  onOpenImportantLinks: () => void;
  /** The footer menu has links, and the merchant shows them (`kamui_footer_show_links`). */
  showImportantLinks: boolean;
}) {
  const { t, languageName } = useTranslation();
  const { store, currency } = useTwilight();

  const currencyLabel = currency?.name || currency?.symbol || currency?.code || 'SAR';

  // Same shape, same three conditions, as HeaderNav's own NavFooter -- the two
  // never disagree about what the store supports.
  const switchers: {
    key: StoreSwitcher;
    show: boolean;
    icon: ReactNode;
    label: string;
    value?: string;
  }[] = [
    {
      key: 'language',
      show: !!store?.settings?.is_multilingual,
      icon: <LanguagesIcon aria-hidden="true" />,
      label: t('blocks.header.change_language', 'Change language'),
      value: languageName,
    },
    {
      key: 'currency',
      show: !!store?.settings?.currencies_enabled,
      icon: <Money01Icon aria-hidden="true" />,
      label: t('blocks.header.change_currency', 'Change currency'),
      value: currencyLabel,
    },
    {
      key: 'branch',
      show: !!store?.scope,
      icon: <MapPinIcon aria-hidden="true" />,
      label: t('blocks.header.branches', 'Branch'),
      value: store?.scope?.name,
    },
  ];
  const rows = switchers.filter((row) => row.show);

  if (!rows.length && !showImportantLinks) return null;

  return (
    <div className="account-sheet__list">
      {rows.map((row) => (
        <ListButton
          key={row.key}
          icon={row.icon}
          label={row.label}
          value={row.value}
          onClick={() => openSwitcher(row.key, onClose)}
        />
      ))}

      {showImportantLinks && (
        <ListButton
          icon={<RightToLeftListBulletIcon aria-hidden="true" />}
          label={t('blocks.footer.important_links', 'Important links')}
          testId="account-sheet-important-links"
          onClick={onOpenImportantLinks}
        />
      )}
    </div>
  );
}

/**
 * "My Account" sheet the mobile bottom bar's account tab opens: the customer's own links first
 * (or a login card for a guest), then the settings (language, currency, branch, important links)
 * and the store's contacts, the same ones the footer lists.
 *
 * Mounted once in {@link ThemeLayout}, which owns `open` and shares it with
 * {@link MobileBottomBar}. Styling: `04-components/mobile-account-sheet.scss`.
 */
export function MobileAccountSheet({ open, onClose, onOpenImportantLinks }: MobileAccountSheetProps) {
  const { t, locale } = useTranslation();
  const { isLoggedIn } = useUser();
  const { theme } = useTwilight();
  const fs = readFooterSettings(theme?.settings as Record<string, unknown> | undefined, locale);

  const footerLinks = useFooterMenu(fs.show.links);

  useCloseOnDesktop(open, onClose);

  // Fades + slides the cards in, staggered -- same entrance as ImportantLinksSheet's
  // own rows. Reset on close so it replays from the top next time the sheet opens.
  const [itemsIn, setItemsIn] = useState(false);
  useEffect(() => {
    if (!open) {
      setItemsIn(false);
      return;
    }
    const stagger = setTimeout(() => setItemsIn(true), ROWS_IN_DELAY_MS);
    return () => clearTimeout(stagger);
  }, [open]);

  // A link to the current page doesn't change the route, which is what closes the sheet otherwise.
  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as Element).closest('a[href]:not([target="_blank"])')) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('common.titles.my_account', 'My Account')}
      className="account-sheet"
    >
      <div
        role="presentation"
        className={`account-sheet__content${itemsIn ? ' is-in' : ''}`}
        onClick={closeOnLink}
      >
        {isLoggedIn ? <UserMenuCard open={open} /> : <LoginCard onClose={onClose} />}
        <SettingsList
          onClose={onClose}
          onOpenImportantLinks={onOpenImportantLinks}
          showImportantLinks={footerLinks.length > 0}
        />
        {fs.show.contact && (
          <section className="account-sheet__contacts">
            <h4 className="account-sheet__heading">{t('blocks.footer.social', 'Contact us')}</h4>
            <StoreContacts fs={fs} />
          </section>
        )}
      </div>
    </BottomSheet>
  );
}
