import { Suspense, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SallaAppsIcons } from '@salla.sa/twilight-components-react/apps-icons';
import { SallaTrustBadges } from '@salla.sa/twilight-components-react/trust-badges';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot, useIsClient } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ImageModal } from '@salla.sa/twilight-theme-engine/modal';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { useFooterMenu } from '../../hooks/useFooterMenu';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import {
  KAMUI_FOOTER_DEFAULTS,
  footerRootStyle,
  isDemoText,
  readFooterSettings,
  readSocialLinks,
  type FooterSection,
  type KamuiFooterSettings,
} from '../../lib/theme/kamuiFooterSettings';
import { KAMUI_HEADER_DEFAULTS, readKamuiBrand } from './kamuiHeaderSettings';
import { SocialLinks } from './SocialLinks';
import { StoreContacts } from './StoreContacts';

/** Salla's value-added-tax badge icon (70×70, CDN-resized) — a platform
 *  asset shared by every store, not specific to any one theme. */
const TAX_ICON_URL =
  'https://cdn.salla.network/cdn-cgi/image/fit=scale-down,width=70,height=70,onerror=redirect,format=auto/images/tax.png?v=2.0.5';

/** Saudi Business Center (SBC) logo, CDN-versioned like the tax icon -- also a
 *  platform asset, not theme-specific. */
const SBC_ICON_URL = 'https://cdn.salla.network/images/sbc.png?v=2.0.5';

function BadgeText({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="store-footer__badge-text">
      <span className="store-footer__badge-label">{label}</span>
      <b>{children}</b>
    </span>
  );
}

/**
 * The store's value-added-tax registration: the tax number, plus the certificate as
 * the tax icon that opens the certificate image full size in a modal. Nothing shows
 * when the store has no tax number.
 */
function FooterTax() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const number = store.settings?.tax?.number;
  const certificate = store.settings?.tax?.certificate;
  if (!number) return null;

  const title = t('common.elements.tax_certificate', 'Tax Certificate');
  return (
    <div className="store-footer__badge" data-testid="store-footer-tax">
      {certificate && (
        <>
          <button
            type="button"
            data-testid="store-footer-tax-certificate"
            className="store-footer__badge-button"
            aria-label={title}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <img src={TAX_ICON_URL} alt="" width={40} height={50} loading="lazy" decoding="async" />
          </button>
          {/* Its own boundary: the modal's code loads lazily, and the footer must not wait for it
              to hydrate (see `ThemeLayout`). */}
          <Suspense fallback={null}>
            <ImageModal
              isOpen={open}
              onClose={() => setOpen(false)}
              src={certificate}
              alt={title}
              title={title}
            />
          </Suspense>
        </>
      )}
      <BadgeText label={t('common.elements.tax_number', 'Tax Number')}>{number}</BadgeText>
    </div>
  );
}

/**
 * The store's Saudi Business Center certificate: a "Trusted by Business Platform" badge that
 * opens the certificate's page on the SBC site so visitors can verify the merchant. Nothing
 * shows when the store has no certificate.
 */
function FooterSbc() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const id = store.settings?.certificate?.id;
  if (!id) return null;

  return (
    <a
      href={`https://eauthenticate.saudibusiness.gov.sa/certificate-details/${encodeURIComponent(id)}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="store-footer-sbc"
      className="store-footer__badge"
    >
      <img src={SBC_ICON_URL} alt={`SBC ${id}`} width={56} height={40} loading="lazy" decoding="async" />
      <BadgeText label={t('blocks.footer.sbc_trusted_by', 'Trusted by')}>
        {t('blocks.footer.sbc_platform', 'Business Platform')}
      </BadgeText>
    </a>
  );
}

/** The tax registration, the SBC badge and Salla's commercial / freelance certificate, side by side. */
function FooterTrust({ fs }: { fs: KamuiFooterSettings }) {
  // The certificate's logo is dark or white. The light footer turns dark with the dark theme too.
  const { isDark } = useKamuiTheme();
  return (
    <div className="store-footer__trust" data-testid="store-footer-trust">
      <FooterTax />
      <FooterSbc />
      <SallaTrustBadges dark={fs.isDark || isDark} />
    </div>
  );
}

/** The footer menu's links. Only the columns layout gives them a heading. */
function FooterLinks({ heading }: { heading?: string }) {
  const items = useFooterMenu(true);
  if (!items.length) return null;

  return (
    <div className="store-footer__links" data-testid="store-footer-links">
      {heading && <h3>{heading}</h3>}
      <ul className="store-footer__menu">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={item.url}
              className="store-footer__menu-link"
              {...(item.target && item.target !== '_self'
                ? { target: item.target, rel: 'noopener noreferrer' }
                : {})}
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** App-store / Google-Play buttons. Nothing shows -- not even the wrapping
 *  div -- when the store has neither link set. */
function FooterApps() {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  if (!store.apps?.appstore && !store.apps?.googleplay) return null;

  return (
    <div className="store-footer__apps" data-testid="store-footer-apps">
      {isClient && (
        <SallaAppsIcons
          apps={store.apps}
          appsTitle={t('blocks.footer.download_apps', 'Get our apps')}
        />
      )}
    </div>
  );
}

/**
 * The logo and the store's name, as the merchant set them in the Theme Editor. A merchant logo
 * (light, and optionally dark) replaces the Kamui mark; both images are in the markup and CSS
 * shows the one for the active theme, so the server render needs no theme detection.
 */
function FooterLogo({ fs }: { fs: KamuiFooterSettings }) {
  const { theme } = useTwilight();
  const { t } = useTranslation();
  const brand = readKamuiBrand(theme?.settings);
  // The footer has room for a longer line than the header's own default.
  const tagline =
    brand.subtitle === KAMUI_HEADER_DEFAULTS.brandSubtitle
      ? t('kamui.brand.tagline')
      : brand.subtitle;
  const light = fs.logo || KAMUI_FOOTER_DEFAULTS.logo;
  const dark = fs.logoDark || light;
  const alt = brand.name || brand.accent || tagline ? '' : t('kamui.brand.name');
  const imageClass = `kamui-brand__logo${fs.logo ? ' kamui-brand__logo--custom' : ''}`;

  return (
    <Link to="/" className="store-footer__logo kamui-brand">
      <img
        src={light}
        alt={alt}
        width={46}
        height={46}
        data-testid="store-footer-logo"
        className={`${imageClass}${dark !== light ? ' kamui-footer-logo--light' : ''}`}
      />
      {dark !== light && (
        <img
          src={dark}
          alt={alt}
          width={46}
          height={46}
          loading="lazy"
          decoding="async"
          data-testid="store-footer-logo-dark"
          className={`${imageClass} kamui-footer-logo--dark`}
        />
      )}
      <span className="kamui-brand__text">
        {(brand.name || brand.accent) && (
          <span className="kamui-brand__name">
            {brand.name} {brand.accent && <span className="kamui-brand__accent">{brand.accent}</span>}
          </span>
        )}
        {tagline && <span className="kamui-brand__sub">{tagline}</span>}
      </span>
    </Link>
  );
}

/** The Theme Editor's text, else the store's own description (its HTML), else the theme's. */
function FooterDescription({ fs }: { fs: KamuiFooterSettings }) {
  const { store } = useTwilight();
  const { t } = useTranslation();

  if (!fs.description && !isDemoText(store.description)) {
    return (
      <div
        className="store-footer__desc"
        data-testid="store-footer-desc"
        dangerouslySetInnerHTML={{ __html: store.description ?? '' }}
      />
    );
  }
  return (
    <p className="store-footer__desc" data-testid="store-footer-desc">
      {fs.description || t('kamui.footer.description')}
    </p>
  );
}

/** Centered layout: every part stacked in one centered column. */
function FooterCenteredBody({ fs }: { fs: KamuiFooterSettings }) {
  const { store } = useTwilight();
  return (
    <div className="store-footer__centered kamui-container">
      {fs.show.about && (
        <>
          <FooterLogo fs={fs} />
          <FooterDescription fs={fs} />
        </>
      )}
      {fs.show.contact && <StoreContacts fs={fs} />}
      {fs.show.social && <SocialLinks links={readSocialLinks(store.social, fs)} />}
      {fs.show.links && <FooterLinks />}
      {fs.show.payments && <FooterTrust fs={fs} />}
      {fs.show.apps && <FooterApps />}
    </div>
  );
}

/** Columns layout: the brand (logo, description, social links, certificates), the footer menu and
 *  the contacts in the merchant's `kamui_footer_order`, then the app buttons. */
function FooterColumnsBody({ fs }: { fs: KamuiFooterSettings }) {
  const { store } = useTwilight();
  const { t } = useTranslation();

  const columns: Record<FooterSection, ReactNode> = {
    about: (fs.show.about || fs.show.social || fs.show.payments) && (
      <div key="about" className="store-footer__brand" data-testid="store-footer-brand">
        {fs.show.about && (
          <>
            <FooterLogo fs={fs} />
            <FooterDescription fs={fs} />
          </>
        )}
        {fs.show.social && <SocialLinks links={readSocialLinks(store.social, fs)} />}
        {fs.show.payments && <FooterTrust fs={fs} />}
      </div>
    ),
    links: fs.show.links && (
      <FooterLinks key="links" heading={t('blocks.footer.important_links', 'Important links')} />
    ),
    contact: fs.show.contact && (
      <div key="contact" className="store-footer__contact" data-testid="store-footer-contact">
        <h3>{t('blocks.footer.social', 'Contact us')}</h3>
        <StoreContacts fs={fs} />
      </div>
    ),
  };

  return (
    <div className="store-footer__columns kamui-container">
      {fs.order.map((section) => columns[section])}
      {fs.show.apps && <FooterApps />}
    </div>
  );
}

/**
 * Storefront footer, on every screen size.
 *
 * Fork of the engine `Footer`: the same data and hook slots, in the Kamui look, driven by the
 * footer Theme Editor settings (`lib/theme/kamuiFooterSettings.ts`). The contacts, the social and
 * menu links come from React, so they are there with the page instead of loading in place.
 * Styles: `06-kamui/footer.scss`. Upgrade notes: `FORKS.md`.
 */
export function Footer() {
  const { store, theme } = useTwilight();
  const { t, locale } = useTranslation();
  const fs = readFooterSettings(theme?.settings as Record<string, unknown> | undefined, locale);
  const storeName = isDemoText(store.name) ? t('kamui.brand.name') : store.name;

  return (
    <footer
      className={`store-footer store-footer--${fs.layout}${fs.isDark ? ' store-footer--dark' : ''}`}
      style={footerRootStyle(fs) as CSSProperties | undefined}
    >
      <HookSlot name="footer:start" />

      <div className="store-footer__inner">
        {fs.layout === 'centered' ? <FooterCenteredBody fs={fs} /> : <FooterColumnsBody fs={fs} />}
      </div>

      <div className="store-footer__bottom kamui-container">
        <div className="copyright-text">
          <HookSlot
            name="copyright"
            context={{ storeName }}
            fallback={
              <>
                {t('blocks.footer.copyright', 'All rights reserved')} © {new Date().getFullYear()}{' '}
                <Link to="/">{storeName}</Link>
                <MadeWithSalla className="store-footer__salla" />
              </>
            }
          />
        </div>

        {fs.show.payments && (
          <div className="store-footer__payments">
            <SallaPayments />
          </div>
        )}
      </div>

      <HookSlot name="footer:end" />
    </footer>
  );
}
