import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ComponentType, CSSProperties, KeyboardEvent, MouseEvent, SVGProps } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { ChevronDownIcon, CloseIcon, DiscountTagIcon, LanguagesIcon, MapPinIcon } from '../icons';
import { KAMUI_ICONS, KAMUI_LINKS, KAMUI_STORE_CONTACT, kamuiExMini } from '../home/kamui/kamuiAssets';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useFirstInteraction } from '../../hooks/useFirstInteraction';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { useScrollLock } from '../../hooks/useScrollLock';
import { afterNextPaint } from '../../lib/afterNextPaint';
import { pruneUntitled } from '../../lib/menuOverflow';
import { openStoreSwitcher } from '../../lib/storeSwitchers';
import { readFooterSettings, whatsappUrl } from '../../lib/theme/kamuiFooterSettings';
import type { KamuiThemePreference } from '../../lib/theme/kamuiTheme';
import { KamuiBrandMark } from './KamuiBrandMark';
import { readKamuiBrand, readKamuiDrawerSettings } from './kamuiHeaderSettings';
import {
  HeartIcon,
  MonitorIcon,
  MoonIcon,
  PackageIcon,
  PersonIcon,
  SparkIcon,
  SunIcon,
  SupportIcon,
  TicketIcon,
  WhatsAppIcon,
} from './kamuiShellIcons';

export interface KamuiNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TRANSITION_MS = 340;
/** Anchor of the "browse by character" section on the home page. */
const EX_GALLERY_ID = 'kamui-ex-gallery';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type Translate = (key: string, fallback: string) => string;

interface DrawerLink {
  title: string;
  url: string;
  newTab?: boolean;
  /** 0 = direct child; deeper menu levels are listed in the same group, indented. */
  depth?: number;
}

interface DrawerRow {
  title: string;
  url?: string;
  newTab?: boolean;
  image?: string;
  icon?: Icon;
  children?: DrawerLink[];
}

const subscribeNothing = () => () => {};
const isSafeUrl = (url?: string | null): url is string =>
  !!url && !/^(?:#|javascript:|data:|vbscript:)/i.test(url.trim());

/** A picture for a menu item that has none of its own, guessed from its name. */
function guessPicture(title: string): Pick<DrawerRow, 'image' | 'icon'> {
  const gems = /جواهر|جوهرة|الماس|gem|diamond/i.test(title);
  const ex = /اكستريم|اكسريم|إكستريم|extreme/i.test(title);
  if (gems && ex) return { image: KAMUI_ICONS.fragment };
  if (gems) return { image: KAMUI_ICONS.diamond };
  if (ex) return { image: kamuiExMini('38') };
  if (/عروض|خصم|تخفيض|offer|sale/i.test(title)) return { icon: DiscountTagIcon };
  if (/تيكت|تذكرة|تذاكر|ticket/i.test(title)) return { icon: TicketIcon };
  if (/خدم|service/i.test(title)) return { icon: SparkIcon };
  if (/حساب|account/i.test(title)) return { image: KAMUI_ICONS.opbrLogo };
  return {};
}

function flatten(items: MenuItem[], depth = 0): DrawerLink[] {
  return items.flatMap((item) => [
    ...(isSafeUrl(item.url)
      ? [{ title: item.title, url: item.url, newTab: item.target === '_blank', depth }]
      : []),
    ...flatten(item.children ?? [], depth + 1),
  ]);
}

/** The store's own header menu (Salla dashboard → القوائم) as drawer rows. */
function menuRows(items: MenuItem[]): DrawerRow[] {
  return pruneUntitled(items)
    .map((item) => ({
      title: item.title,
      url: isSafeUrl(item.url) ? item.url : undefined,
      newTab: item.target === '_blank',
      ...(item.image ? { image: item.image } : guessPicture(item.title)),
      children: flatten(item.children ?? []),
    }))
    .filter((row) => row.url || row.children.length > 0);
}

/** Kamui's own categories, for a store whose menu is still empty. */
function defaultRows(t: Translate): DrawerRow[] {
  return [
    {
      title: t('kamui.menu.all_accounts', 'جميع الحسابات'),
      url: '/products',
      image: KAMUI_ICONS.opbrLogo,
    },
    {
      title: t('kamui.menu.gems', 'حسابات الجواهر'),
      url: KAMUI_LINKS.gemsAll,
      image: KAMUI_ICONS.diamond,
      children: [
        { title: t('kamui.menu.gems_android', 'جواهر أندرويد'), url: KAMUI_LINKS.gemsAndroid },
        { title: t('kamui.menu.gems_iphone', 'جواهر آيفون'), url: KAMUI_LINKS.gemsIphone },
      ],
    },
    {
      title: t('kamui.menu.ex', 'حسابات الاكستريم'),
      url: KAMUI_LINKS.exAll,
      image: kamuiExMini('38'),
      children: [
        { title: t('kamui.menu.ex_1_10', '1–10 اكستريم'), url: KAMUI_LINKS.ex1To10 },
        { title: t('kamui.menu.ex_11_20', '11–20 اكستريم'), url: KAMUI_LINKS.ex11To20 },
        { title: t('kamui.menu.ex_21_plus', '21+ اكستريم'), url: KAMUI_LINKS.ex21Plus },
      ],
    },
    {
      title: t('kamui.menu.gems_ex', 'جواهر + اكستريم'),
      image: KAMUI_ICONS.fragment,
      children: [
        { title: t('kamui.menu.android', 'أندرويد'), url: KAMUI_LINKS.gemsExAndroid },
        { title: t('kamui.menu.iphone', 'آيفون'), url: KAMUI_LINKS.gemsExIphone },
      ],
    },
  ];
}

function RowPicture({ image, icon: Glyph, tone = 'crimson' }: Pick<DrawerRow, 'image' | 'icon'> & { tone?: 'crimson' | 'wa' }) {
  const [failed, setFailed] = useState(false);
  if (Glyph) {
    return (
      <span className={`kamui-drawer__item-media kamui-drawer__item-media--${tone}`} aria-hidden="true">
        <Glyph className="kamui-drawer__item-svg" />
      </span>
    );
  }
  if (!image || failed) {
    return <span className="kamui-drawer__item-media kamui-drawer__item-media--empty" aria-hidden="true" />;
  }
  return (
    <span className="kamui-drawer__item-media" aria-hidden="true">
      <img
        src={image}
        alt=""
        width={32}
        height={32}
        decoding="async"
        className="kamui-drawer__item-img"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

const newTabProps = (newTab?: boolean) =>
  newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

/** A menu item with sub-items: a button that opens the list below it. */
function AccordionRow({
  id,
  row,
  showIcon,
  onNavigate,
}: {
  id: string;
  row: DrawerRow;
  showIcon: boolean;
  onNavigate: () => void;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const state = expanded ? ' is-expanded' : '';
  const links: DrawerLink[] = [
    ...(row.url
      ? [
          {
            title: `${t('blocks.header.browse_all', 'تصفّح كل')} ${row.title}`,
            url: row.url,
            newTab: row.newTab,
          },
        ]
      : []),
    ...(row.children ?? []),
  ];

  return (
    <>
      <button
        type="button"
        className={`kamui-drawer__row kamui-drawer__row--accordion${state}`}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="kamui-drawer__row-start">
          {showIcon && <RowPicture image={row.image} icon={row.icon} />}
          <span className="kamui-drawer__label">{row.title}</span>
        </span>
        <ChevronDownIcon className="kamui-drawer__chevron" aria-hidden="true" />
      </button>
      {/* `inert` keeps the closed list out of the Tab order and away from screen readers. */}
      <div id={id} className={`kamui-drawer__accordion${state}`} inert={!expanded}>
        <div className="kamui-drawer__accordion-inner">
          <ul className="kamui-drawer__sublist">
            {links.map((link) => (
              <li key={`${link.url} ${link.title}`}>
                <Link
                  to={link.url}
                  className="kamui-drawer__sublink"
                  style={
                    link.depth
                      ? { paddingInlineStart: `${0.75 + Math.min(link.depth, 3) * 0.9}rem` }
                      : undefined
                  }
                  onClick={onNavigate}
                  {...newTabProps(link.newTab)}
                >
                  <span className="kamui-drawer__subdot" aria-hidden="true" />
                  <span>{link.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

const THEME_OPTIONS: ReadonlyArray<[KamuiThemePreference, string, string, Icon]> = [
  ['light', 'kamui.menu.light', 'فاتح', SunIcon],
  ['dark', 'kamui.menu.dark', 'داكن', MoonIcon],
  ['system', 'kamui.menu.auto', 'تلقائي', MonitorIcon],
];

/** Light · dark · automatic, as one radio group: Tab reaches it once, arrows change it. */
function ThemeChoice() {
  const { t, isRTL } = useTranslation();
  const { preference, setPreference } = useKamuiTheme();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = THEME_OPTIONS.length - 1;
    const next = { ArrowDown: 1, ArrowUp: -1, ArrowRight: isRTL ? -1 : 1, ArrowLeft: isRTL ? 1 : -1 };
    let target: number;
    if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = last;
    else if (event.key in next) {
      target = (index + next[event.key as keyof typeof next] + last + 1) % (last + 1);
    } else return;
    event.preventDefault();
    setPreference(THEME_OPTIONS[target][0]);
    buttons.current[target]?.focus();
  };

  return (
    <div className="kamui-drawer__theme-section">
      <span id="kamui-drawer-theme-label" className="kamui-drawer__theme-label">
        {t('kamui.menu.appearance', 'المظهر')}
      </span>
      <div
        className="kamui-theme-segmented"
        role="radiogroup"
        aria-labelledby="kamui-drawer-theme-label"
      >
        {THEME_OPTIONS.map(([value, key, fallback, Glyph], index) => {
          const selected = preference === value;
          return (
            <button
              key={value}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              className={`kamui-theme-segmented__btn${selected ? ' is-selected' : ''}`}
              onClick={() => setPreference(value)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <Glyph />
              <span>{t(key, fallback)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The menu: a floating panel on the right with the store's own header menu, a WhatsApp row for
 * custom accounts, the light / dark switch, account links, language and currency, and support.
 *
 * Theme Editor (group "header"): `kamui_drawer_style`, `kamui_drawer_width`,
 * `kamui_drawer_show_category_icons`, `kamui_drawer_show_theme_switch`,
 * `kamui_drawer_show_account_links`, `kamui_drawer_show_support`, plus the shared
 * `kamui_logo_*` / `kamui_brand_*` brand settings. Styles: `06-kamui/header.scss`.
 */
export function KamuiNavDrawer({ open, onClose }: KamuiNavDrawerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  const [itemsIn, setItemsIn] = useState(false);
  // Loaded at the visitor's first move, so the menu is ready before the drawer opens without
  // adding a request to the page load.
  const interacted = useFirstInteraction();
  const { data, isPending } = useQuery({ ...menu.queries.header(), enabled: interacted || open });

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
    <DrawerPanel
      rootRef={rootRef}
      entered={entered}
      itemsIn={itemsIn}
      menuItems={isPending ? null : (data ?? [])}
      onClose={onClose}
    />
  );
}

interface DrawerPanelProps {
  rootRef: React.RefObject<HTMLDivElement | null>;
  entered: boolean;
  itemsIn: boolean;
  /** `null` while the store's menu loads. */
  menuItems: MenuItem[] | null;
  onClose: () => void;
}

function DrawerPanel({ rootRef, entered, itemsIn, menuItems, onClose }: DrawerPanelProps) {
  const { t, languageName, locale } = useTranslation();
  const { store, currency, theme } = useTwilight();
  const { isLoggedIn } = useUser();
  const brand = readKamuiBrand(
    theme?.settings,
    store?.logo,
    t('kamui.header.brand_sub', 'كاموي ستور')
  );
  const drawer = readKamuiDrawerSettings(theme?.settings);
  const { whatsapp } = readFooterSettings(
    theme?.settings as Record<string, unknown> | undefined,
    locale
  );
  const customUrl =
    whatsappUrl(
      whatsapp.display || KAMUI_STORE_CONTACT.whatsappDisplay,
      t('kamui.menu.custom_message', 'مرحباً كاموي ستور، أرغب في طلب حساب مخصص')
    ) || KAMUI_STORE_CONTACT.whatsappUrl;

  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, entered);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const portalTarget = useSyncExternalStore(
    subscribeNothing,
    () => document.body,
    () => null
  );
  if (!portalTarget) return null;

  const storeRows = menuItems ? menuRows(menuItems) : [];
  const rows = storeRows.length ? storeRows : defaultRows(t);
  // The store's menu may already link to the offers page: never list it twice.
  const hasOffers = rows.some((row) => /\/offers\/?(?:[?#]|$)/.test(row.url ?? ''));

  // On the home page the character section is a scroll away; elsewhere the link opens home at it.
  const goToCharacters = (e: MouseEvent) => {
    onClose();
    const section = document.getElementById(EX_GALLERY_ID);
    if (!section) return;
    e.preventDefault();
    // After the drawer gave the scroll position back to the page.
    window.setTimeout(() => section.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  };

  // Orders, wishlist and profile need an account: a guest gets Salla's login window instead.
  const openForMember = (e: MouseEvent) => {
    onClose();
    if (isLoggedIn || !window.salla?.event) return;
    e.preventDefault();
    window.salla.event.dispatch('login::open');
  };

  const canSwitchLocale = !!store?.settings?.is_multilingual || !!store?.settings?.currencies_enabled;
  const hasSocial = Object.entries(store?.social ?? {}).some(([k, v]) => !!v && k !== 'whatsapp');
  const hasSecondary =
    drawer.showAccountLinks || drawer.showSupport || canSwitchLocale || !!store?.scope;

  const memberLinks: Array<[string, string, Icon]> = [
    ['/account/wishlist', t('kamui.menu.wishlist', 'المفضلة'), HeartIcon],
    ['/account/orders', t('kamui.menu.orders', 'طلباتي'), PackageIcon],
    ['/account/profile', t('kamui.menu.account', 'حسابي'), PersonIcon],
  ];

  let index = 0;
  const place = () => ({ '--kamui-item-i': index++ }) as CSSProperties;

  return createPortal(
    <div
      ref={rootRef}
      id="kamui-nav-drawer"
      className={`kamui-drawer-root${entered ? ' is-open' : ''}`}
      style={drawer.style}
      {...drawer.attrs}
      role="dialog"
      aria-modal="true"
      aria-label={t('kamui.menu.title', 'قائمة التنقل')}
    >
      <div className="kamui-drawer__backdrop" role="presentation" onClick={onClose} />

      <div ref={panelRef} tabIndex={-1} className="kamui-drawer__panel">
        <div className="kamui-drawer__head">
          <Link
            to="/"
            className="kamui-brand kamui-drawer__brand"
            aria-label={store?.name || 'Kamui Store'}
            onClick={onClose}
          >
            <KamuiBrandMark brand={brand} size={36} />
          </Link>
          <button
            type="button"
            className="kamui-drawer__close"
            aria-label={t('kamui.menu.close', 'إغلاق القائمة')}
            onClick={onClose}
          >
            <CloseIcon aria-hidden="true" />
          </button>
        </div>

        <div className="kamui-drawer__body">
          <nav aria-label={t('kamui.menu.main_nav', 'التنقل الرئيسي')}>
            {menuItems === null ? (
              <ul className="kamui-drawer__list" aria-busy="true">
                {Array.from({ length: 6 }, (_, i) => (
                  <li key={i} className="kamui-drawer__skel" aria-hidden="true">
                    <span />
                    <span />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className={`kamui-drawer__list${itemsIn ? ' is-in' : ''}`}>
                <li className="kamui-drawer__item" style={place()}>
                  <Link to="/" className="kamui-drawer__row" onClick={onClose}>
                    <span className="kamui-drawer__row-start">
                      {drawer.showIcons && <RowPicture image={KAMUI_ICONS.logo} />}
                      <span className="kamui-drawer__label">{t('kamui.menu.home', 'الرئيسية')}</span>
                    </span>
                  </Link>
                </li>

                {rows.map((row, i) => (
                  <li key={`${row.title} ${row.url ?? ''}`} className="kamui-drawer__item" style={place()}>
                    {row.children?.length ? (
                      <AccordionRow
                        id={`kamui-drawer-sub-${i}`}
                        row={row}
                        showIcon={drawer.showIcons}
                        onNavigate={onClose}
                      />
                    ) : (
                      <Link
                        to={row.url}
                        className="kamui-drawer__row"
                        onClick={onClose}
                        {...newTabProps(row.newTab)}
                      >
                        <span className="kamui-drawer__row-start">
                          {drawer.showIcons && <RowPicture image={row.image} icon={row.icon} />}
                          <span className="kamui-drawer__label">{row.title}</span>
                        </span>
                      </Link>
                    )}
                  </li>
                ))}

                <li className="kamui-drawer__item" style={place()}>
                  <Link
                    to="/"
                    {...{ hash: EX_GALLERY_ID }}
                    className="kamui-drawer__row"
                    onClick={goToCharacters}
                  >
                    <span className="kamui-drawer__row-start">
                      {drawer.showIcons && <RowPicture image={kamuiExMini('28')} />}
                      <span className="kamui-drawer__label">
                        {t('kamui.menu.by_character', 'تصفح حسب الشخصية')}
                      </span>
                    </span>
                  </Link>
                </li>

                {!hasOffers && (
                  <li className="kamui-drawer__item" style={place()}>
                    <Link to={KAMUI_LINKS.offers} className="kamui-drawer__row" onClick={onClose}>
                      <span className="kamui-drawer__row-start">
                        {drawer.showIcons && <RowPicture icon={DiscountTagIcon} />}
                        <span className="kamui-drawer__label">
                          {t('kamui.menu.offers', 'العروض والخصومات')}
                        </span>
                      </span>
                    </Link>
                  </li>
                )}

                <li className="kamui-drawer__item" style={place()}>
                  <a
                    href={customUrl}
                    className="kamui-drawer__row kamui-drawer__row--custom"
                    onClick={onClose}
                    {...newTabProps(true)}
                  >
                    <span className="kamui-drawer__row-start">
                      {drawer.showIcons && <RowPicture icon={WhatsAppIcon} tone="wa" />}
                      <span className="kamui-drawer__label">
                        {t('kamui.menu.custom', 'طلب حساب مخصص')}
                      </span>
                    </span>
                    <span className="kamui-drawer__pill">{t('kamui.menu.whatsapp', 'واتساب')}</span>
                  </a>
                </li>
              </ul>
            )}
          </nav>

          {(drawer.showThemeSwitch || hasSecondary) && (
            <div className="kamui-drawer__divider" role="separator" />
          )}

          {drawer.showThemeSwitch && <ThemeChoice />}

          {hasSecondary && (
            <nav aria-label={t('kamui.menu.more_links', 'روابط الحساب والمساعدة')}>
              <ul className={`kamui-drawer__secondary${itemsIn ? ' is-in' : ''}`}>
                {/* Signed-in customers get Salla's own account rows, logout included. */}
                {drawer.showAccountLinks && isLoggedIn && (
                  <li className="kamui-drawer__account">
                    <SallaUserMenu inline />
                  </li>
                )}
                {drawer.showAccountLinks &&
                  !isLoggedIn &&
                  memberLinks.map(([url, label, Glyph]) => (
                    <li key={url}>
                      <Link to={url} className="kamui-drawer__sec-link" onClick={openForMember}>
                        <Glyph className="kamui-drawer__sec-svg" />
                        <span className="kamui-drawer__sec-label">{label}</span>
                      </Link>
                    </li>
                  ))}
                {canSwitchLocale && (
                  <li>
                    <button
                      type="button"
                      className="kamui-drawer__sec-link"
                      aria-haspopup="dialog"
                      onClick={() => {
                        onClose();
                        openStoreSwitcher(store?.settings?.is_multilingual ? 'language' : 'currency');
                      }}
                    >
                      <LanguagesIcon className="kamui-drawer__sec-svg" aria-hidden="true" />
                      <span className="kamui-drawer__sec-label">
                        {t('kamui.header.language_currency', 'اللغة والعملة')}
                      </span>
                      <span className="kamui-drawer__sec-meta">
                        {`${languageName || 'العربية'} • ${currency?.code || 'SAR'}`}
                      </span>
                    </button>
                  </li>
                )}
                {store?.scope && (
                  <li>
                    <button
                      type="button"
                      className="kamui-drawer__sec-link"
                      aria-haspopup="dialog"
                      onClick={() => {
                        onClose();
                        openStoreSwitcher('branch');
                      }}
                    >
                      <MapPinIcon className="kamui-drawer__sec-svg" aria-hidden="true" />
                      <span className="kamui-drawer__sec-label">
                        {store.scope.name || t('blocks.header.branches', 'Branches')}
                      </span>
                    </button>
                  </li>
                )}
                {drawer.showSupport && (
                  <li>
                    <a
                      href={whatsapp.url}
                      className="kamui-drawer__sec-link"
                      onClick={onClose}
                      {...newTabProps(true)}
                    >
                      <SupportIcon className="kamui-drawer__sec-svg" />
                      <span className="kamui-drawer__sec-label">
                        {t('kamui.menu.support', 'خدمة العملاء')}
                      </span>
                      <span className="kamui-drawer__sec-meta" dir="ltr">
                        {whatsapp.display}
                      </span>
                    </a>
                  </li>
                )}
              </ul>
            </nav>
          )}

          {drawer.showSupport && hasSocial && (
            <div className="kamui-drawer__social">
              <SallaSocial />
            </div>
          )}
        </div>
      </div>
    </div>,
    portalTarget
  );
}
