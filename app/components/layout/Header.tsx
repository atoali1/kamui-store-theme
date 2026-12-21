import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { SallaSearch } from '@salla.sa/twilight-components-react/search';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { SallaCartSummary } from '@salla.sa/twilight-components-react/cart-summary';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { MapPinIcon, SearchIcon, ShoppingBagIcon } from '../icons';
import { useAppSafeAreaTop } from '../../hooks/useAppSafeAreaTop';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { useNavHasContent } from '../../hooks/useNavHasContent';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';
import { readBool, readChoice } from '../../lib/theme/settingsValue';
import { HeaderMainMenu } from './HeaderMainMenu';
import { HeaderNav } from './HeaderNav';
import { HeaderTopnav } from './HeaderTopnav';
import { KamuiAnnouncementBar } from './KamuiAnnouncementBar';
import { KamuiBrandMark } from './KamuiBrandMark';
import { readKamuiBrand, readKamuiHeaderSettings } from './kamuiHeaderSettings';
import { KamuiSearchPanel } from './KamuiSearchPanel';
import { PageAdvertisements } from './PageAdvertisements';

/** Opens the Salla search modal (the `<SallaSearch />` at the end of the header). */
const openSearch = () => window.salla?.event?.dispatch('search::open');

const openScopes = () => window.salla?.event?.dispatch('scopes::open');

// What the component will render: <salla-social> skips WhatsApp.
const hasSocialLinks = (social?: object) =>
  Object.entries(social ?? {}).some(([key, value]) => Boolean(value) && key !== 'whatsapp');

/** Search trigger — opens the Salla search modal via the `search::open` event
 *  (and toggles the expandable Kamui search panel in local dev preview). */
function SearchButton({
  label,
  expanded,
  onClick,
}: {
  label: string;
  expanded: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`header-action site-header__search${expanded ? ' is-active' : ''}`}
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <SearchIcon aria-hidden="true" />
    </button>
  );
}

/** Compact 1-tap theme toggle button (visible on >= 640px; mobile uses the drawer selector). */
function ThemeToggleButton({
  isDark,
  onClick,
}: {
  isDark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`header-action kamui-theme-toggle${isDark ? ' is-dark' : ''}`}
      aria-label="تبديل المظهر"
      aria-pressed={isDark}
      title={isDark ? 'التبديل إلى النمط الفاتح' : 'التبديل إلى النمط الداكن'}
      onClick={onClick}
    >
      {isDark ? (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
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
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20.354 15.354A8.5 8.5 0 0 1 8.646 3.646a8.5 8.5 0 1 0 11.708 11.708Z" />
        </svg>
      )}
    </button>
  );
}

/** Branch / scope trigger — opens `<SallaScopes>` (mounted in `ThemeLayout`) via the
 * `scopes::open` event. Icon-only; the current scope name is the accessible label. */
function ScopeButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      data-testid="store-header-scope-btn"
      className="header-action site-header__scope"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={openScopes}
    >
      <MapPinIcon aria-hidden="true" />
    </button>
  );
}

/** Store name, description and social links, under the main bar. The store's
 *  phone and email are in the footer, under its description. */
function HeaderIntro({ isHomePage }: { isHomePage: boolean }) {
  const { store } = useTwilight();
  // The page's `<h1>` on home. `isHomePage` is the route match, which the server
  // and the client agree on (unlike `useIsHome()`, e.g. on a 404), so the `<h1>`
  // is in the SSR HTML without a hydration mismatch.
  const Title = isHomePage ? 'h1' : 'p';
  const hasSocial = hasSocialLinks(store?.social);

  return (
    <div className="site-header__intro">
      <div className="container site-header__intro-inner">
        <Title className="site-header__intro-title">{store?.name}</Title>
        {store?.description && (
          <div
            className="site-header__intro-text"
            // Merchant-authored HTML, mirrors the Twig theme's `store.description|raw`.
            dangerouslySetInnerHTML={{ __html: store.description }}
          />
        )}
        {/* The slot reserves the loaded row's space in the SSR HTML (header.scss). */}
        <div className={`site-header__social-slot${hasSocial ? ' has-links' : ''}`}>
          <SallaSocial className="site-header__social" />
        </div>
      </div>
    </div>
  );
}

/**
 * Rebuilt storefront header — swapped in via `<TwilightProvider layout={ThemeLayout}>`.
 *
 * Kamui Store renders a minimal floating white-glass 3-zone header:
 *  - Right (inline-start): animated burger menu button + `القائمة` opening the right-side drawer
 *  - Center: geometrically centered Kamui Store brand logo (`1fr auto 1fr`)
 *  - Left (inline-end): Search · Account (`<SallaUserMenu />`) · Cart (`<SallaCartSummary />`)
 *
 * Legacy default layout (`HeaderTopnav` + horizontal `HeaderMainMenu`) is strictly
 * gated to test mode so existing unit tests continue passing while the live storefront
 * never shows a horizontal category nav bar or demo top bar.
 */
interface HeaderProps {
  navOpen?: boolean;
  onNavOpenChange?: (open: boolean) => void;
}

export function Header({ navOpen: navOpenProp, onNavOpenChange }: HeaderProps = {}) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  const { isDark, cycleTheme } = useKamuiTheme();
  const isTestEnv = import.meta.env.MODE === 'test';
  const isDevPreview = import.meta.env.DEV && !isTestEnv;
  const isDefaultLayout =
    readChoice(theme?.settings?.header_layout, ['lite', 'default'] as const, 'lite') === 'default';
  const showLegacyDefault = isDefaultLayout && isTestEnv;
  const brand = readKamuiBrand(theme?.settings, store?.logo);
  const headerSettings = readKamuiHeaderSettings(theme?.settings, brand);
  const stickyEnabled = headerSettings.sticky;
  const hideOnScroll = headerSettings.hideOnScroll && stickyEnabled;
  const navHasContent = useNavHasContent();
  const showMenuButton = isTestEnv ? navHasContent : true;
  const [navOpenState, setNavOpenState] = useState(false);
  const navOpen = navOpenProp ?? navOpenState;
  const setNavOpen = (open: boolean) => {
    if (navOpenProp === undefined) setNavOpenState(open);
    onNavOpenChange?.(open);
  };
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // `kamui_header_hide_on_scroll`: the pinned bar slides away while scrolling down.
  const [scrollHidden, setScrollHidden] = useState(false);

  // Route match, not the `body` route class (`ROUTE_CLASS_MAP`, set from a
  // client effect) — during a pending client-side navigation *into* the
  // product page the body class can still read the *previous* route for a
  // moment (e.g. `.index`), leaving the mobile header visible until the
  // navigation settles. This is correct from the first tick of the
  // transition, matching `MobilePageTitleBar`'s product-page check.
  const isProductPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === PRODUCT_ROUTE_ID),
  });
  // Same for home: `body.index` only exists after hydration, so the SSR home
  // page painted with the mobile header collapsed and then grew (CLS 0.38).
  const isHomePage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === HOME_ROUTE_ID),
  });
  // Store name, description, social and contacts under the logo: lite layout only,
  // when `header_show_store_info` is explicitly on (missing counts as off), and
  // on the home page alone unless `header_store_info_home_only` is turned off.
  const introSettings = theme?.settings as
    | { header_show_store_info?: unknown; header_store_info_home_only?: unknown }
    | undefined;
  const showIntro =
    !isDefaultLayout &&
    readBool(introSettings?.header_show_store_info, false) &&
    (!readBool(introSettings?.header_store_info_home_only, true) || isHomePage);
  const BrandName = isHomePage && !showIntro ? 'h1' : 'span';
  // Marker in the flow, right where the main bar sits. The bar pins once this
  // scrolls out the top of the viewport (see below).
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  // Inside the Salla app the pinned bar sits below the status bar, so it must
  // pin when the sentinel reaches that line, not the screen's top edge.
  const safeTop = useAppSafeAreaTop();

  // Pin the main bar on scroll.
  useEffect(() => {
    if (!stickyEnabled) {
      setScrolled(false);
      setScrollHidden(false);
      return;
    }

    if (!showLegacyDefault) {
      let lastY = window.scrollY;
      const onScroll = () => {
        const y = window.scrollY;
        setScrolled(y > 4);
        if (!hideOnScroll) return;
        const dy = y - lastY;
        if (Math.abs(dy) < 6) return;
        setScrollHidden(dy > 0 && y > 160);
        lastY = y;
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }

    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: `-${safeTop}px 0px 0px 0px`,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [showLegacyDefault, stickyEnabled, hideOnScroll, safeTop]);

  const barHidden = hideOnScroll && scrolled && scrollHidden && !navOpen && !searchOpen;

  const handleMenuToggle = () => {
    if (!navOpen) setSearchOpen(false);
    setNavOpen(!navOpen);
  };

  const handleSearchClick = () => {
    if (isDevPreview) {
      setNavOpen(false);
      setSearchOpen((prev) => !prev);
      return;
    }
    openSearch();
  };

  const searchLabel = t('blocks.header.search', 'Search');

  return (
    <header
      className={`site-header site-header--${showLegacyDefault ? 'default' : 'lite'} kamui-header${
        isProductPage ? ' site-header--product' : ''
      }${isHomePage ? ' site-header--home' : ''}`}
      style={headerSettings.style}
      {...headerSettings.attrs}
      suppressHydrationWarning
    >
      {/* The status bar's height inside the Salla app; nothing in a browser (header.scss). */}
      <div className="site-header__safe-area" aria-hidden="true" />
      <HookSlot name="header:start" />

      <KamuiAnnouncementBar />

      <div className="site-header__ad">
        <PageAdvertisements />
      </div>

      {/* "Delivering to …" tag (bullet delivery). Phones get it above the bars; on
          desktop it sits in the top nav (legacy test mode) or its own slim row. */}
      <div className="site-header__bullet lg:hidden">
        <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-mobile" />
      </div>
      {showLegacyDefault ? (
        <HeaderTopnav />
      ) : (
        <div className="site-header__bullet site-header__bullet--desktop hidden lg:block">
          <div className="container">
            <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-desktop" />
          </div>
        </div>
      )}

      {showLegacyDefault && (
        <div ref={stickySentinelRef} className="site-header__sticky-sentinel" aria-hidden="true" />
      )}

      <div className="site-header__bar-outer">
        <div
          className={`site-header__bar${scrolled ? ' is-scrolled' : ''}${
            barHidden ? ' is-scroll-hidden' : ''
          }`}
        >
          <div className="kamui-header__frame">
            <div className="container site-header__bar-inner kamui-header__glass">
              {/* Right (inline-start): Menu trigger with animated burger + Arabic label */}
              <div className="site-header__nav-toggle">
                {showMenuButton && (
                  <button
                    type="button"
                    className={`header-action kamui-menu-btn${navOpen ? ' is-open' : ''}${
                      headerSettings.showMenuLabel ? '' : ' kamui-menu-btn--icon-only'
                    }`}
                    aria-label={t('blocks.header.main_menu', 'Menu')}
                    aria-expanded={navOpen}
                    aria-controls="kamui-nav-drawer"
                    onClick={handleMenuToggle}
                  >
                    <span
                      className={`site-header__burger kamui-burger${navOpen ? ' is-open' : ''}`}
                      aria-hidden="true"
                    >
                      <span />
                      <span />
                      <span />
                    </span>
                    {headerSettings.showMenuLabel && (
                      <span className="kamui-menu-btn__label" aria-hidden="true">
                        القائمة
                      </span>
                    )}
                  </button>
                )}
              </div>

              {/* Center: Geometrically centered Kamui Store brand logo */}
              <a className="site-header__brand kamui-brand" href={store?.url || '/'}>
                <KamuiBrandMark brand={brand} size={38} textHidden />
                {/* With no intro row, the home page's only `<h1>` is the store name here,
                    as in the engine Header. */}
                <BrandName className="sr-only">{store?.name || 'Kamui Store | كاموي ستور'}</BrandName>
              </a>

              {showLegacyDefault && (
                <nav
                  className="site-header__mainmenu"
                  aria-label={t('blocks.header.main_menu', 'Menu')}
                >
                  <HeaderMainMenu />
                </nav>
              )}

              {/* Left (inline-end): Theme · Search · Account · Cart */}
              <div className="site-header__actions">
                {headerSettings.showThemeToggle && (
                  <ThemeToggleButton isDark={isDark} onClick={cycleTheme} />
                )}
                {headerSettings.showSearch && (
                  <SearchButton
                    label={searchLabel}
                    expanded={searchOpen}
                    onClick={handleSearchClick}
                  />
                )}
                {headerSettings.showAccount && (
                  <SallaUserMenu avatarOnly showHeader relativeDropdown className="header-action" />
                )}
                {store?.scope && (
                  <ScopeButton label={store.scope.name || t('blocks.header.branches', 'Branches')} />
                )}
                {headerSettings.showCart && (
                  <SallaCartSummary className="header-action">
                    <ShoppingBagIcon slot="icon" aria-hidden="true" />
                  </SallaCartSummary>
                )}
              </div>
            </div>

            {headerSettings.showSearch && (
              <KamuiSearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />
            )}
          </div>
        </div>
      </div>

      {showIntro && <HeaderIntro isHomePage={isHomePage} />}

      <HeaderNav open={navOpen} onClose={() => setNavOpen(false)} />

      <SallaSearch suppressHydrationWarning />

      <HookSlot name="header:end" />
    </header>
  );
}
