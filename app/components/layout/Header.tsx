import { useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { SallaSearch } from '@salla.sa/twilight-components-react/search';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaUserMenu } from '@salla.sa/twilight-components-react/user-menu';
import { SallaCartSummary } from '@salla.sa/twilight-components-react/cart-summary';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { MapPinIcon, SearchIcon, ShoppingBagIcon } from '../icons';
import { useAppSafeAreaTop } from '../../hooks/useAppSafeAreaTop';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../lib/routeIds';
import { openStoreSwitcher } from '../../lib/storeSwitchers';
import { readBool } from '../../lib/theme/settingsValue';
import { KamuiAnnouncementBar } from './KamuiAnnouncementBar';
import { KamuiBrandMark } from './KamuiBrandMark';
import { KamuiNavDrawer } from './KamuiNavDrawer';
import { readKamuiBrand, readKamuiHeaderSettings } from './kamuiHeaderSettings';
import { MoonIcon, SunIcon } from './kamuiShellIcons';
import { PageAdvertisements } from './PageAdvertisements';

/** Opens the Salla search window (the `<SallaSearch />` at the end of the header). */
const openSearch = () => window.salla?.event?.dispatch('search::open');

// What the component will render: <salla-social> skips WhatsApp.
const hasSocialLinks = (social?: object) =>
  Object.entries(social ?? {}).some(([key, value]) => Boolean(value) && key !== 'whatsapp');

/**
 * Light / dark switch (from 640px up; phones have it in the menu). Both icons are in the page
 * and the stylesheet shows the right one, because the server can't know the visitor's choice.
 */
function ThemeToggleButton() {
  const { t } = useTranslation();
  const { isDark, cycleTheme } = useKamuiTheme();
  return (
    <button
      type="button"
      className="header-action kamui-theme-toggle"
      aria-label={t('kamui.header.theme', 'تبديل المظهر')}
      aria-pressed={isDark}
      title={
        isDark
          ? t('kamui.header.to_light', 'التبديل إلى النمط الفاتح')
          : t('kamui.header.to_dark', 'التبديل إلى النمط الداكن')
      }
      onClick={cycleTheme}
    >
      <SunIcon className="kamui-theme-toggle__sun" />
      <MoonIcon className="kamui-theme-toggle__moon" />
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

/** Whether the bar is pinned, and whether it slid away while scrolling down. */
function usePinnedBar(sticky: boolean, hideOnScroll: boolean) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [slidAway, setSlidAway] = useState(false);
  // Inside the Salla app the bar pins below the status bar, not at the screen's top edge.
  const safeTop = useAppSafeAreaTop();

  // The bar itself is `position: sticky`. This only watches the empty marker right before it,
  // to switch to the smaller, more solid look once the page moves under the bar.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sticky || !sentinel || typeof IntersectionObserver === 'undefined') {
      setScrolled(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      rootMargin: `-${safeTop}px 0px 0px 0px`,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sticky, safeTop]);

  useEffect(() => {
    if (!sticky || !hideOnScroll) {
      setSlidAway(false);
      return;
    }
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const moved = y - lastY;
      if (Math.abs(moved) < 6) return;
      setSlidAway(moved > 0 && y > 160);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sticky, hideOnScroll]);

  return { sentinelRef, scrolled, slidAway: scrolled && slidAway };
}

interface HeaderProps {
  navOpen?: boolean;
  onNavOpenChange?: (open: boolean) => void;
}

/**
 * The storefront header, given to the engine through `<TwilightProvider layout={ThemeLayout}>`:
 * the announcement bar, then a floating glass bar with the menu button at the start, the Kamui
 * logo in the exact centre, and theme · search · account · cart at the end. Phones keep
 * menu · logo · search · cart; the account is in the bottom bar and the theme in the menu.
 *
 * Search, account and cart are Salla's own components. Styles: `06-kamui/header.scss`.
 */
export function Header({ navOpen: navOpenProp, onNavOpenChange }: HeaderProps = {}) {
  const { store, theme } = useTwilight();
  const { t } = useTranslation();
  const brand = readKamuiBrand(
    theme?.settings,
    store?.logo,
    t('kamui.header.brand_sub', 'كاموي ستور')
  );
  const settings = readKamuiHeaderSettings(theme?.settings, brand);
  const { sentinelRef, scrolled, slidAway } = usePinnedBar(settings.sticky, settings.hideOnScroll);

  const [navOpenState, setNavOpenState] = useState(false);
  const navOpen = navOpenProp ?? navOpenState;
  const setNavOpen = (open: boolean) => {
    if (navOpenProp === undefined) setNavOpenState(open);
    onNavOpenChange?.(open);
  };

  // Route matches, not the `body` route class: that one is set from a client effect, so it is
  // missing in the server HTML and still names the previous page while a new one loads.
  const isProductPage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === PRODUCT_ROUTE_ID),
  });
  const isHomePage = useRouterState({
    select: (state) => state.matches.some((match) => match.routeId === HOME_ROUTE_ID),
  });

  // Store name, description and social links under the bar: only when the merchant turns
  // `header_show_store_info` on, and on the home page alone unless told otherwise.
  const introSettings = theme?.settings as
    | { header_show_store_info?: unknown; header_store_info_home_only?: unknown }
    | undefined;
  const showIntro =
    readBool(introSettings?.header_show_store_info, false) &&
    (!readBool(introSettings?.header_store_info_home_only, true) || isHomePage);
  // With no intro row, the home page's only `<h1>` is the store name in the logo link.
  const BrandName = isHomePage && !showIntro ? 'h1' : 'span';

  const menuLabel = t('kamui.header.menu', 'القائمة');
  const searchLabel = t('blocks.header.search', 'Search');
  const scopeLabel = store?.scope?.name || t('blocks.header.branches', 'Branches');

  return (
    <header
      className={`site-header kamui-header${isProductPage ? ' site-header--product' : ''}${
        isHomePage ? ' site-header--home' : ''
      }`}
      style={settings.style}
      {...settings.attrs}
      suppressHydrationWarning
    >
      {/* The status bar's height inside the Salla app; nothing in a browser (header.scss). */}
      <div className="site-header__safe-area" aria-hidden="true" />
      <HookSlot name="header:start" />

      <KamuiAnnouncementBar />

      <div className="site-header__ad">
        <PageAdvertisements />
      </div>

      {/* "Delivering to …" tag (bullet delivery), one row for phones and one for desktop. */}
      <div className="site-header__bullet lg:hidden">
        <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-mobile" />
      </div>
      <div className="site-header__bullet site-header__bullet--desktop hidden lg:block">
        <div className="container">
          <salla-bullet-delivery-tag data-testid="store-header-bullet-delivery-desktop" />
        </div>
      </div>

      <div ref={sentinelRef} className="site-header__sticky-sentinel" aria-hidden="true" />

      <div className={`site-header__bar-outer${settings.sticky ? ' is-sticky' : ''}`}>
        <div
          className={`site-header__bar${scrolled ? ' is-scrolled' : ''}${
            slidAway && !navOpen ? ' is-scroll-hidden' : ''
          }`}
        >
          <div className="kamui-header__frame">
            <div className="site-header__bar-inner kamui-header__glass">
              <div className="site-header__nav-toggle">
                <button
                  type="button"
                  className={`kamui-menu-btn${navOpen ? ' is-open' : ''}${
                    settings.showMenuLabel ? '' : ' kamui-menu-btn--icon-only'
                  }`}
                  aria-label={menuLabel}
                  aria-haspopup="dialog"
                  aria-expanded={navOpen}
                  aria-controls="kamui-nav-drawer"
                  onClick={() => setNavOpen(!navOpen)}
                >
                  <span className={`kamui-burger${navOpen ? ' is-open' : ''}`} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  {settings.showMenuLabel && (
                    <span className="kamui-menu-btn__label" aria-hidden="true">
                      {menuLabel}
                    </span>
                  )}
                </button>
              </div>

              <Link to="/" className="site-header__brand kamui-brand">
                <KamuiBrandMark brand={brand} size={38} textHidden />
                <BrandName className="sr-only">{store?.name || 'Kamui Store'}</BrandName>
              </Link>

              <div className="site-header__actions">
                {settings.showThemeToggle && <ThemeToggleButton />}
                {settings.showSearch && (
                  <button
                    type="button"
                    className="header-action site-header__search"
                    aria-label={searchLabel}
                    aria-haspopup="dialog"
                    onClick={openSearch}
                  >
                    <SearchIcon aria-hidden="true" />
                  </button>
                )}
                {settings.showAccount && (
                  <SallaUserMenu avatarOnly showHeader relativeDropdown className="header-action" />
                )}
                {store?.scope && (
                  <button
                    type="button"
                    data-testid="store-header-scope-btn"
                    className="header-action site-header__scope"
                    aria-label={scopeLabel}
                    aria-haspopup="dialog"
                    title={scopeLabel}
                    onClick={() => openStoreSwitcher('branch')}
                  >
                    <MapPinIcon aria-hidden="true" />
                  </button>
                )}
                {settings.showCart && (
                  <SallaCartSummary className="header-action">
                    <ShoppingBagIcon slot="icon" aria-hidden="true" />
                  </SallaCartSummary>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showIntro && <HeaderIntro isHomePage={isHomePage} />}

      <KamuiNavDrawer open={navOpen} onClose={() => setNavOpen(false)} />

      <SallaSearch suppressHydrationWarning />

      <HookSlot name="header:end" />
    </header>
  );
}
