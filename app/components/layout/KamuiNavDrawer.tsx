import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { ChevronDownIcon, CloseIcon, DiscountTagIcon, LanguagesIcon } from '../icons';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { useScrollLock } from '../../hooks/useScrollLock';
import { afterNextPaint } from '../../lib/afterNextPaint';
import { pruneUntitled } from '../../lib/menuOverflow';
import { openStoreSwitcher } from '../../lib/storeSwitchers';
import type { KamuiThemePreference } from '../../lib/theme/kamuiTheme';
import { KamuiBrandMark } from './KamuiBrandMark';
import { readKamuiBrand, readKamuiDrawerSettings } from './kamuiHeaderSettings';
import { readFooterSettings, whatsappUrl } from '../../lib/theme/kamuiFooterSettings';

export interface KamuiNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TRANSITION_MS = 340;
// The WhatsApp number comes from the footer/contact setting `kamui_whatsapp_number`
// (default +966 56 056 9948); this is the built-in fallback link only.
const CUSTOM_ACCOUNT_WA_MESSAGE = 'مرحباً كاموي ستور، أرغب في طلب حساب مخصص';
const CUSTOM_ACCOUNT_WA_URL = whatsappUrl('+966560569948', CUSTOM_ACCOUNT_WA_MESSAGE);

const subscribeNothing = () => () => {};

interface PrimaryNavChild {
  id: string;
  label: string;
  href: string;
}

interface PrimaryNavItem {
  id: string;
  label: string;
  href?: string;
  iconImg?: string;
  iconKind?: 'offers' | 'custom' | 'none';
  external?: boolean;
  badge?: string;
  scrollTargetId?: string;
  children?: PrimaryNavChild[];
}

const PRIMARY_NAV_ITEMS: PrimaryNavItem[] = [
  {
    id: 'home',
    label: 'الرئيسية',
    href: '/',
    iconImg: '/assets/kamui/icons/kamui-logo.webp',
  },
  {
    id: 'all-accounts',
    label: 'جميع الحسابات',
    href: '/products',
    iconImg: '/assets/kamui/icons/opbr-logo.webp',
  },
  {
    id: 'gems',
    label: 'حسابات الجواهر',
    iconImg: '/assets/kamui/icons/rainbow-diamond.webp',
    children: [
      {
        id: 'gems-android',
        label: 'جواهر أندرويد',
        href: '/products?os=android&minDiamonds=3000',
      },
      {
        id: 'gems-ios',
        label: 'جواهر آيفون',
        href: '/products?os=ios&minDiamonds=3000',
      },
    ],
  },
  {
    id: 'extreme',
    label: 'حسابات الاكستريم',
    iconImg: '/assets/kamui/ex-mini/38.webp',
    children: [
      {
        id: 'ex-1-10',
        label: '1–10 اكستريم',
        href: '/products?exTier=1-10',
      },
      {
        id: 'ex-11-20',
        label: '11–20 اكستريم',
        href: '/products?exTier=11-20',
      },
      {
        id: 'ex-21-plus',
        label: '21+ اكستريم',
        href: '/products?exTier=21+',
      },
    ],
  },
  {
    id: 'gems-extreme',
    label: 'جواهر + اكستريم',
    iconImg: '/assets/kamui/icons/fragment.webp',
    children: [
      {
        id: 'gems-ex-android',
        label: 'أندرويد',
        href: '/products?os=android&minDiamonds=2000&exTier=1-10',
      },
      {
        id: 'gems-ex-ios',
        label: 'آيفون',
        href: '/products?os=ios&minDiamonds=2000&exTier=1-10',
      },
    ],
  },
  {
    id: 'browse-character',
    label: 'تصفح حسب الشخصية',
    href: '/#kamui-ex-gallery',
    scrollTargetId: 'kamui-ex-gallery',
    iconImg: '/assets/kamui/ex-mini/28.webp',
  },
  {
    id: 'offers',
    label: 'العروض والخصومات',
    href: '/products?offers=1',
    iconKind: 'offers',
  },
  {
    id: 'custom-request',
    label: 'طلب حساب مخصص',
    href: CUSTOM_ACCOUNT_WA_URL,
    iconKind: 'custom',
    external: true,
    badge: 'واتساب',
  },
];

function WhatsAppSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.98.58 3.83 1.57 5.39L2 22l4.78-1.56a9.95 9.95 0 0 0 5.25 1.49c5.51 0 9.98-4.47 9.98-9.98C22.01 6.47 17.54 2 12.03 2Zm0 18.18c-1.64 0-3.17-.49-4.45-1.33l-.32-.2-2.84.93.94-2.77-.21-.33a8.18 8.18 0 0 1-1.36-4.5c0-4.53 3.69-8.22 8.24-8.22 4.53 0 8.22 3.69 8.22 8.22 0 4.53-3.69 8.2-8.22 8.2Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06 0 1.21.88 2.39 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
    </svg>
  );
}

function HeartSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572" />
    </svg>
  );
}

function PackageSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
      <path d="M12 12L4 7.5" />
    </svg>
  );
}

function UserSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.5-6 8-6s8 2 8 6" />
    </svg>
  );
}

function SupportSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <path d="M4 13h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4v-6z" />
      <path d="M20 13h-2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2v-6z" />
    </svg>
  );
}

function SunSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M4.93 4.93l1.41 1.41" />
      <path d="M17.66 17.66l1.41 1.41" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="M4.93 19.07l1.41-1.41" />
      <path d="M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.354 15.354A8.5 8.5 0 0 1 8.646 3.646a8.5 8.5 0 1 0 11.708 11.708Z" />
    </svg>
  );
}

function MonitorSmallIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8" />
      <path d="M12 16v4" />
    </svg>
  );
}

const THEME_OPTIONS: ReadonlyArray<{
  value: KamuiThemePreference;
  label: string;
  Icon: () => React.JSX.Element;
}> = [
  { value: 'light', label: 'فاتح', Icon: SunSmallIcon },
  { value: 'dark', label: 'داكن', Icon: MoonSmallIcon },
  { value: 'system', label: 'تلقائي', Icon: MonitorSmallIcon },
];

/** A real destination — the menus API uses `#` / empty for "group only" items. */
const isLinkable = (url?: string): url is string => !!url && url !== '#';

/**
 * The merchant's header menu (Salla dashboard → القوائم) in the drawer's item
 * shape: root items with their sub-items (deeper levels are flattened into the
 * same accordion), the menu image as the row icon, and the parent's own link
 * as a first "browse all" row.
 */
function menuToNavItems(items: MenuItem[], browseAll: string): PrimaryNavItem[] {
  const flatten = (list: MenuItem[]): MenuItem[] =>
    list.flatMap((child) => [child, ...flatten(child.children ?? [])]);

  return items.map((item) => {
    const children = flatten(item.children ?? []).filter((child) => isLinkable(child.url));
    const navItem: PrimaryNavItem = {
      id: `menu-${item.id}`,
      label: item.title,
      href: isLinkable(item.url) ? item.url : undefined,
      iconImg: item.image || undefined,
      iconKind: item.image ? undefined : 'none',
      external: item.target === '_blank',
    };
    if (children.length) {
      navItem.children = [
        ...(isLinkable(item.url)
          ? [{ id: `menu-${item.id}-all`, label: `${browseAll} ${item.title}`, href: item.url }]
          : []),
        ...children.map((child) => ({
          id: `menu-${item.id}-${child.id}`,
          label: child.title,
          href: child.url,
        })),
      ];
    }
    return navItem;
  });
}

/** The drawer's rows: the built-in Kamui links, or the store's header menu. */
function useDrawerItems(source: 'kamui' | 'salla'): PrimaryNavItem[] {
  const { t } = useTranslation();
  const { data, isSuccess } = useQuery({
    ...menu.queries.header(),
    enabled: source === 'salla',
  });
  if (source !== 'salla') return PRIMARY_NAV_ITEMS;
  const items = pruneUntitled(data ?? []);
  if (!isSuccess) return [];
  // An empty menu falls back to the built-in links rather than an empty drawer.
  return items.length
    ? menuToNavItems(items, t('blocks.header.browse_all', 'عرض الكل'))
    : PRIMARY_NAV_ITEMS;
}

function PrimaryNavIcon({
  item,
  withPlaceholder,
}: {
  item: PrimaryNavItem;
  withPlaceholder: boolean;
}) {
  if (item.iconKind === 'none') {
    // Keeps titles aligned with the rows that do have a menu image.
    return withPlaceholder ? (
      <span className="kamui-drawer__item-media kamui-drawer__item-media--empty" aria-hidden="true" />
    ) : null;
  }

  if (item.iconImg) {
    return (
      <span className="kamui-drawer__item-media" aria-hidden="true">
        <img
          src={item.iconImg}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          className="kamui-drawer__item-img"
        />
      </span>
    );
  }

  if (item.iconKind === 'offers') {
    return (
      <span className="kamui-drawer__item-media kamui-drawer__item-media--crimson" aria-hidden="true">
        <DiscountTagIcon className="kamui-drawer__item-svg" />
      </span>
    );
  }

  return (
    <span className="kamui-drawer__item-media kamui-drawer__item-media--wa" aria-hidden="true">
      <WhatsAppSmallIcon />
    </span>
  );
}

/**
 * Physical right-side pearl-white floating navigation drawer for Kamui Store.
 * Works identically from the physical right edge on both Desktop (400px) and Mobile (min(90vw, 400px)).
 *
 * Theme Editor (group "header"): `kamui_drawer_links_source` (built-in Kamui links or the
 * store's header menu from Salla), `kamui_drawer_style`, `kamui_drawer_width`,
 * `kamui_drawer_show_category_icons`, `kamui_drawer_show_theme_switch`,
 * `kamui_drawer_show_account_links`, `kamui_drawer_show_support`, plus the shared
 * `kamui_logo_*` / `kamui_brand_*` brand settings.
 */
export function KamuiNavDrawer({ open, onClose }: KamuiNavDrawerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  const [itemsIn, setItemsIn] = useState(false);

  useScrollLock(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    setEntered(false);
    setItemsIn(false);
    const timer = setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!mounted || !open) return;
    void rootRef.current?.offsetWidth;
    const cancelEnter = afterNextPaint(() => setEntered(true));
    const staggerTimer = setTimeout(() => setItemsIn(true), 120);
    return () => {
      cancelEnter();
      clearTimeout(staggerTimer);
    };
  }, [mounted, open]);

  if (!mounted) return null;

  return (
    <KamuiNavDrawerContent
      rootRef={rootRef}
      entered={entered}
      itemsIn={itemsIn}
      onClose={onClose}
    />
  );
}

interface KamuiNavDrawerContentProps {
  rootRef: React.RefObject<HTMLDivElement | null>;
  entered: boolean;
  itemsIn: boolean;
  onClose: () => void;
}

function KamuiNavDrawerContent({
  rootRef,
  entered,
  itemsIn,
  onClose,
}: KamuiNavDrawerContentProps) {
  const { languageName, locale } = useTranslation();
  const { store, currency, theme } = useTwilight();
  const { preference, setPreference } = useKamuiTheme();
  const brand = readKamuiBrand(theme?.settings, store?.logo);
  const drawer = readKamuiDrawerSettings(theme?.settings);
  const whatsapp = readFooterSettings(
    theme?.settings as Record<string, unknown> | undefined,
    locale
  ).whatsapp;
  const navItems = useDrawerItems(drawer.linksSource).map((item) =>
    item.id === 'custom-request'
      ? { ...item, href: whatsappUrl(whatsapp.display, CUSTOM_ACCOUNT_WA_MESSAGE) || item.href }
      : item
  );
  const withIconPlaceholder = navItems.some((item) => item.iconKind !== 'none');
  const panelRef = useRef<HTMLDivElement>(null);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({});

  useDialogFocus(panelRef, entered);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleAccordion = useCallback((id: string) => {
    setOpenAccordions((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleScrollLinkClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>, targetId?: string) => {
      onClose();
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        window.setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    },
    [onClose]
  );

  const canSwitchLocalization =
    !!store?.settings?.is_multilingual || !!store?.settings?.currencies_enabled;

  const handleOpenLocalization = useCallback(() => {
    onClose();
    if (store?.settings?.is_multilingual) {
      openStoreSwitcher('language');
    } else if (store?.settings?.currencies_enabled) {
      openStoreSwitcher('currency');
    } else {
      openStoreSwitcher('language');
    }
  }, [onClose, store?.settings?.currencies_enabled, store?.settings?.is_multilingual]);

  const portalTarget = useSyncExternalStore(
    subscribeNothing,
    () => document.body,
    () => null
  );

  if (!portalTarget) return null;

  const hasSecondary = drawer.showAccountLinks || drawer.showSupport || canSwitchLocalization;
  const currencyLabel = currency?.code || currency?.symbol || 'SAR';
  const locSummary = [languageName || 'العربية', currencyLabel].filter(Boolean).join(' • ');

  return createPortal(
    <div
      ref={rootRef}
      id="kamui-nav-drawer"
      className={`kamui-drawer-root${entered ? ' is-open' : ''}`}
      style={drawer.style}
      {...drawer.attrs}
      role="dialog"
      aria-modal="true"
      aria-label="قائمة التنقل"
    >
      <div className="kamui-drawer__backdrop" role="presentation" onClick={onClose} />

      <div ref={panelRef} tabIndex={-1} className="kamui-drawer__panel">
        {/* Header */}
        <div className="kamui-drawer__head">
          <a href={store?.url || '/'} className="kamui-brand kamui-drawer__brand" onClick={onClose}>
            <KamuiBrandMark brand={brand} size={36} />
          </a>

          <button
            type="button"
            className="kamui-drawer__close"
            aria-label="إغلاق القائمة"
            onClick={onClose}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="kamui-drawer__body">
          <nav aria-label="التنقل الرئيسي">
            <ul className={`kamui-drawer__list${itemsIn ? ' is-in' : ''}`}>
              {navItems.map((item, idx) => {
                const isExpanded = !!openAccordions[item.id];
                const style = { '--kamui-item-i': idx } as CSSProperties;

                if (item.children?.length) {
                  const subId = `kamui-drawer-sub-${item.id}`;
                  return (
                    <li key={item.id} className="kamui-drawer__item" style={style}>
                      <button
                        type="button"
                        className={`kamui-drawer__row kamui-drawer__row--accordion${
                          isExpanded ? ' is-expanded' : ''
                        }`}
                        aria-expanded={isExpanded}
                        aria-controls={subId}
                        onClick={() => toggleAccordion(item.id)}
                      >
                        <span className="kamui-drawer__row-start">
                          {drawer.showIcons && (
                            <PrimaryNavIcon item={item} withPlaceholder={withIconPlaceholder} />
                          )}
                          <span className="kamui-drawer__label">{item.label}</span>
                        </span>
                        <ChevronDownIcon className="kamui-drawer__chevron" aria-hidden="true" />
                      </button>

                      <div
                        id={subId}
                        className={`kamui-drawer__accordion${isExpanded ? ' is-expanded' : ''}`}
                      >
                        <div className="kamui-drawer__accordion-inner">
                          <ul className="kamui-drawer__sublist">
                            {item.children.map((child) => (
                              <li key={child.id}>
                                <a
                                  href={child.href}
                                  className="kamui-drawer__sublink"
                                  onClick={onClose}
                                >
                                  <span className="kamui-drawer__subdot" aria-hidden="true" />
                                  <span>{child.label}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li key={item.id} className="kamui-drawer__item" style={style}>
                    <a
                      href={item.href || '/'}
                      className={`kamui-drawer__row${item.external ? ' kamui-drawer__row--custom' : ''}`}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      onClick={(e) => handleScrollLinkClick(e, item.scrollTargetId)}
                    >
                      <span className="kamui-drawer__row-start">
                        {drawer.showIcons && (
                          <PrimaryNavIcon item={item} withPlaceholder={withIconPlaceholder} />
                        )}
                        <span className="kamui-drawer__label">{item.label}</span>
                      </span>
                      {item.badge && <span className="kamui-drawer__pill">{item.badge}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Clean Divider */}
          {(drawer.showThemeSwitch || hasSecondary) && (
            <div className="kamui-drawer__divider" role="separator" />
          )}

          {/* Appearance / Theme Selector */}
          {drawer.showThemeSwitch && (
            <div className="kamui-drawer__theme-section">
              <span id="kamui-drawer-theme-label" className="kamui-drawer__theme-label">
                المظهر
              </span>
              <div
                className="kamui-theme-segmented"
                role="radiogroup"
                aria-labelledby="kamui-drawer-theme-label"
              >
                {THEME_OPTIONS.map(({ value, label, Icon }) => {
                  const selected = preference === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`kamui-theme-segmented__btn${selected ? ' is-selected' : ''}`}
                      onClick={() => setPreference(value)}
                    >
                      <Icon />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Secondary Navigation */}
          {hasSecondary && (
            <nav aria-label="روابط الحساب والمساعدة">
              <ul className={`kamui-drawer__secondary${itemsIn ? ' is-in' : ''}`}>
                {drawer.showAccountLinks && (
                  <>
                    <li>
                      <a href="/wishlist" className="kamui-drawer__sec-link" onClick={onClose}>
                        <HeartSmallIcon />
                        <span>المفضلة</span>
                      </a>
                    </li>
                    <li>
                      <a href="/orders" className="kamui-drawer__sec-link" onClick={onClose}>
                        <PackageSmallIcon />
                        <span>طلباتي</span>
                      </a>
                    </li>
                    <li>
                      <a href="/profile" className="kamui-drawer__sec-link" onClick={onClose}>
                        <UserSmallIcon />
                        <span>حسابي</span>
                      </a>
                    </li>
                  </>
                )}
                {canSwitchLocalization && (
                  <li>
                    <button
                      type="button"
                      className="kamui-drawer__sec-link kamui-drawer__sec-btn"
                      aria-haspopup="dialog"
                      onClick={handleOpenLocalization}
                    >
                      <LanguagesIcon className="kamui-drawer__sec-svg" aria-hidden="true" />
                      <span>اللغة والعملة</span>
                      <span className="kamui-drawer__sec-meta">{locSummary}</span>
                    </button>
                  </li>
                )}
                {drawer.showSupport && (
                  <>
                    <li>
                      <a
                        href={whatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="kamui-drawer__sec-link"
                        onClick={onClose}
                      >
                        <SupportSmallIcon />
                        <span>خدمة العملاء</span>
                      </a>
                    </li>
                    <li>
                      <a
                        href={whatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="kamui-drawer__sec-link"
                        onClick={onClose}
                      >
                        <WhatsAppSmallIcon />
                        <span>تواصل معنا</span>
                        <span className="kamui-drawer__sec-meta" dir="ltr">
                          {whatsapp.display}
                        </span>
                      </a>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </div>,
    portalTarget
  );
}
