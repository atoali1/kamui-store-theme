import { Suspense, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SallaAppsIcons } from '@salla.sa/twilight-components-react/apps-icons';
import { SallaContacts } from '@salla.sa/twilight-components-react/contacts';
import { SallaSocial } from '@salla.sa/twilight-components-react/social';
import { SallaMenu } from '@salla.sa/twilight-components-react/menu';
import { SallaTrustBadges } from '@salla.sa/twilight-components-react/trust-badges';
import { SallaPayments } from '@salla.sa/twilight-components-react/payments';
import { useQuery } from '@tanstack/react-query';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { HookSlot, useIsClient } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ImageModal } from '@salla.sa/twilight-theme-engine/modal';
import { MadeWithSalla } from '@salla.sa/twilight-theme-engine/layout';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import {
  KAMUI_FOOTER_DEFAULTS,
  footerRootAttributes,
  readFooterSettings,
  type FooterSection,
  type KamuiFooterSettings,
  type SocialNetwork,
} from '../../lib/theme/kamuiFooterSettings';

/** Salla's value-added-tax badge icon (70×70, CDN-resized) — a platform
 *  asset shared by every store, not specific to any one theme. */
const TAX_ICON_URL =
  'https://cdn.salla.network/cdn-cgi/image/fit=scale-down,width=70,height=70,onerror=redirect,format=auto/images/tax.png?v=2.0.5';

function isDemoStoreContacts(contacts?: Record<string, unknown> | null): boolean {
  if (!contacts) return true;
  const values = Object.values(contacts)
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());
  if (!values.length) return true;
  return values.some(
    (v) => v.includes('8001111210') || v.includes('support@salla.sa') || v.includes('salla.sa')
  );
}

function isDemoStoreDescription(description?: string | null): boolean {
  if (!description || !description.trim()) return true;
  return /رائد|raed|سلة|demo store/i.test(description);
}

/**
 * Whether the footer shows Kamui's own WhatsApp card instead of the store's
 * Salla contacts: in dev preview and when the store still has Salla's demo
 * contacts (never under test, which renders the store's real data).
 */
function useKamuiContactsMode(): boolean {
  const { store } = useTwilight();
  const isTestEnv = import.meta.env.MODE === 'test';
  return (
    !isTestEnv &&
    (import.meta.env.DEV ||
      isDemoStoreContacts(store.contacts as Record<string, unknown> | undefined))
  );
}

function FooterWhatsAppIcon() {
  return (
    <svg
      className="kamui-footer-wa__icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.98.58 3.83 1.57 5.39L2 22l4.78-1.56a9.95 9.95 0 0 0 5.25 1.49c5.51 0 9.98-4.47 9.98-9.98C22.01 6.47 17.54 2 12.03 2Zm0 18.18c-1.64 0-3.17-.49-4.45-1.33l-.32-.2-2.84.93.94-2.77-.21-.33a8.18 8.18 0 0 1-1.36-4.5c0-4.53 3.69-8.22 8.24-8.22 4.53 0 8.22 3.69 8.22 8.22 0 4.53-3.69 8.2-8.22 8.2Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.63.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06 0 1.21.88 2.39 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.16-.47-.29Z" />
    </svg>
  );
}

function KamuiWhatsAppContact({
  fs,
  compact = false,
  dark = false,
}: {
  fs: KamuiFooterSettings;
  compact?: boolean;
  dark?: boolean;
}) {
  return (
    <a
      href={fs.whatsapp.url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="kamui-footer-whatsapp"
      className={`kamui-footer-wa${compact ? ' kamui-footer-wa--compact' : ''}${
        dark ? ' kamui-footer-wa--dark' : ''
      }`}
    >
      <span className="kamui-footer-wa__badge" aria-hidden="true">
        <FooterWhatsAppIcon />
      </span>
      <span className="kamui-footer-wa__text">
        <span className="kamui-footer-wa__label">{fs.whatsapp.label}</span>
        <span className="kamui-footer-wa__number" dir="ltr">
          {fs.whatsapp.display}
        </span>
      </span>
    </a>
  );
}

/** The merchant's optional support e-mail, hours and note, each only when set. */
function FooterSupportInfo({ fs, centered = false }: { fs: KamuiFooterSettings; centered?: boolean }) {
  const { t } = useTranslation();
  if (!fs.supportEmail && !fs.supportHours && !fs.supportNote) return null;

  return (
    <ul
      data-testid="kamui-footer-support"
      className={`kamui-footer-support${centered ? ' kamui-footer-support--centered' : ''}`}
    >
      {fs.supportEmail && (
        <li className="kamui-footer-support__item">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
          <a href={`mailto:${fs.supportEmail}`} className="kamui-footer-support__link" dir="ltr">
            <span className="sr-only">{t('blocks.footer.email', 'Email')}: </span>
            {fs.supportEmail}
          </a>
        </li>
      )}
      {fs.supportHours && (
        <li className="kamui-footer-support__item">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>{fs.supportHours}</span>
        </li>
      )}
      {fs.supportNote && (
        <li className="kamui-footer-support__note">{fs.supportNote}</li>
      )}
    </ul>
  );
}

/** Simple monochrome glyphs for the merchant's own social links. */
const SOCIAL_ICONS: Record<SocialNetwork, ReactNode> = {
  instagram: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  tiktok: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 3.4-2.47V9.67a5.66 5.66 0 0 0-6.46 5.6 5.66 5.66 0 0 0 5.66 5.66 5.66 5.66 0 0 0 5.66-5.66V9.01a7.33 7.33 0 0 0 4.28 1.37V7.32a4.28 4.28 0 0 1-3.2-1.5Z" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.9 2h3.07l-6.7 7.66L23.16 22h-6.17l-4.83-6.32L6.63 22H3.56l7.17-8.2L3.16 2h6.33l4.37 5.78L18.9 2Zm-1.08 18.17h1.7L8.55 3.74H6.73l11.09 16.43Z" />
    </svg>
  ),
  snapchat: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5c3 0 5.2 2.3 5.2 5.3v2.6l1.6-.5c.6-.2 1.1.5.6 1l-1.9 1.3c.6 1.7 1.9 3 3.6 3.6.5.2.5.8 0 1-1 .4-2 .5-2.4.7-.2.6-.3 1.2-.9 1.2-.8 0-1.7-.4-2.9 0-1 .4-1.7 1.4-2.9 1.4s-1.9-1-2.9-1.4c-1.2-.4-2.1 0-2.9 0-.6 0-.7-.6-.9-1.2-.4-.2-1.4-.3-2.4-.7-.5-.2-.5-.8 0-1 1.7-.6 3-1.9 3.6-3.6l-1.9-1.3c-.5-.5 0-1.2.6-1l1.6.5V7.8c0-3 2.2-5.3 5.2-5.3Z" />
    </svg>
  ),
  youtube: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
    </svg>
  ),
  discord: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.8 16.8a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 10.8 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.5c.5-4.4-.8-8.2-2.9-11.5ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z" />
    </svg>
  ),
  telegram: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3Z" />
    </svg>
  ),
};

const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  x: 'X',
  snapchat: 'Snapchat',
  youtube: 'YouTube',
  discord: 'Discord',
  telegram: 'Telegram',
};

/**
 * The store's social links: Salla's `<salla-social>` (links from the store
 * settings), the merchant's own links from the Theme Editor, or both --
 * per `kamui_social_source`. Nothing when the section is switched off.
 */
function FooterSocial({ fs, className }: { fs: KamuiFooterSettings; className?: string }) {
  if (!fs.show.social) return null;
  const showStore = fs.socialSource !== 'custom';
  const custom = fs.socialSource !== 'store' ? fs.social : [];
  // Two rows ("both"): a tighter gap under the store's own row.
  const storeClass = custom.length && className ? className.replace('mb-6', 'mb-3') : className;

  return (
    <>
      {showStore && <SallaSocial {...(storeClass ? { className: storeClass } : {})} />}
      {custom.length > 0 && (
        <ul
          data-testid="kamui-footer-social"
          className={`kamui-footer-social${className ? ` ${className}` : ''}`}
        >
          {custom.map((link) => (
            <li key={link.network} className="kamui-footer-social__item">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label={SOCIAL_LABELS[link.network]}
                title={SOCIAL_LABELS[link.network]}
              >
                {SOCIAL_ICONS[link.network]}
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * The store's value-added-tax registration: the tax number, plus the certificate as
 * the tax icon that opens the certificate image full size in a modal. Nothing shows
 * when the store has no tax number.
 */
function FooterTax({ dark }: { dark: boolean }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const number = store.settings?.tax?.number;
  const certificate = store.settings?.tax?.certificate;
  if (!number) return null;

  return (
    <div
      data-testid="store-footer-tax"
      className="store-footer__tax flex items-end gap-2 rtl:space-x-reverse"
    >
      {certificate && (
        <>
          <button
            type="button"
            data-testid="store-footer-tax-certificate"
            className="store-footer__tax-cert shrink-0"
            aria-label={t('common.elements.tax_certificate', 'Tax Certificate')}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <img
              src={TAX_ICON_URL}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              width={40}
              height={50}
              loading="lazy"
              decoding="async"
              className="w-10 rounded-sm transition-opacity hover:opacity-80"
            />
          </button>
          {/* Its own boundary: the modal's code loads lazily, and the footer must not wait for it
              to hydrate (see `ThemeLayout`). */}
          <Suspense fallback={null}>
            <ImageModal
              isOpen={open}
              onClose={() => setOpen(false)}
              src={certificate}
              alt={t('common.elements.tax_certificate', 'Tax Certificate')}
              title={t('common.elements.tax_certificate', 'Tax Certificate')}
            />
          </Suspense>
        </>
      )}
      <div>
        <p className={`mb-1 text-sm opacity-70 ${dark ? 'text-white' : ''}`}>
          {t('common.elements.tax_number', 'Tax Number')}
        </p>
        <b className="text-sm">{number}</b>
      </div>
    </div>
  );
}

/** Saudi Business Center (SBC) logo, CDN-versioned like the tax icon -- also a
 *  platform asset, not theme-specific. */
const SBC_ICON_URL = 'https://cdn.salla.network/images/sbc.png?v=2.0.5';

/**
 * The store's Saudi Business Center certificate: a "Trusted by Business Platform" badge that
 * opens the certificate's page on the SBC site so visitors can verify the merchant. Nothing
 * shows when the store has no certificate.
 */
function FooterSbc({ dark }: { dark: boolean }) {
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
      className="store-footer__sbc flex items-center gap-2.5 transition-opacity hover:opacity-75"
    >
      <img
        src={SBC_ICON_URL}
        alt={`SBC ${id}`}
        width={56}
        height={40}
        loading="lazy"
        decoding="async"
        className="h-10 w-14 rounded-sm"
      />
      <div>
        <p className={`text-xs opacity-70 ${dark ? 'text-white' : ''}`}>
          {t('blocks.footer.sbc_trusted_by', 'Trusted by')}
        </p>
        <b className="text-sm">{t('blocks.footer.sbc_platform', 'Business Platform')}</b>
      </div>
    </a>
  );
}

/** Trust badges, the tax registration and the SBC badge, side by side (wrapping on narrow columns). */
function FooterTrust({ dark, centered }: { dark: boolean; centered: boolean }) {
  return (
    <div
      data-testid="store-footer-trust"
      className={`store-footer__trust flex flex-wrap items-end gap-x-6 gap-y-3${centered ? ' justify-center' : ''}`}
    >
      <FooterTax dark={dark} />
      <FooterSbc dark={dark} />
      <SallaTrustBadges {...(dark ? { dark: true } : {})} />
    </div>
  );
}

/**
 * The footer's own menu of ("important") links -- skipped entirely when
 * `inSheet`, for a theme that opens it from somewhere else of its own (a
 * mobile account sheet, a dedicated links screen, …) instead; showing it
 * again down here would just be a redundant second copy. `heading` wraps it
 * in the grid layout's own `.store-footer__links` column; the centered
 * layout's inline row has none. Nothing shows once the footer menu comes back
 * empty, or when the merchant hides the section.
 */
function FooterLinksMenu({
  inSheet,
  className,
  heading,
  dark,
  hidden = false,
}: {
  inSheet: boolean;
  className: string;
  heading?: string;
  dark: boolean;
  hidden?: boolean;
}) {
  const { locale } = useTranslation();
  // Loaded and empty: no column, so no heading over nothing. Shown while loading.
  const { data: items, isSuccess } = useQuery({
    queryKey: ['menus', 'footer', locale],
    queryFn: () => menu.footer(),
    staleTime: 5 * 60 * 1000,
    enabled: !inSheet && !hidden,
  });
  if (inSheet || hidden || (isSuccess && !items?.length)) return null;

  const links = <SallaMenu source="footer" className={className} suppressHydrationWarning />;
  if (!heading) return links;

  return (
    <div className="store-footer__links" data-testid="store-footer-links">
      <h3 className={`mb-3 text-lg font-bold lg:mb-5 ${dark ? 'text-white' : 'text-gray-900'}`}>
        {heading}
      </h3>
      {links}
    </div>
  );
}

/** App-store / Google-Play buttons. Nothing shows -- not even the wrapping
 *  div -- when the store has neither link set. */
function FooterApps({ className }: { className: string }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  if (!store.apps?.appstore && !store.apps?.googleplay) return null;

  return (
    <div data-testid="store-footer-apps" className={`store-footer__apps ${className}`}>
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
 * The logo link, same shape in both layouts -- only its own spacing differs.
 * A merchant logo (light, and optionally dark) replaces the Kamui mark; both
 * images are in the markup and CSS shows the one for the active theme, so
 * the server render needs no theme detection.
 */
function FooterLogo({ className, fs }: { className: string; fs: KamuiFooterSettings }) {
  const custom = !!fs.logo;
  const light = fs.logo || KAMUI_FOOTER_DEFAULTS.logo;
  const dark = fs.logoDark || light;
  const imgClass = `kamui-brand__logo kamui-brand__logo--lg${custom ? ' kamui-brand__logo--custom' : ''}`;

  return (
    <Link
      to="/"
      className={`store-footer__logo kamui-brand kamui-brand--footer inline-flex items-center m-0 transition-opacity hover:opacity-85 ${className}`}
    >
      <img
        src={light}
        alt="Kamui Store"
        width={46}
        height={46}
        data-testid="store-footer-logo"
        className={`${imgClass}${dark !== light ? ' kamui-footer-logo--light' : ''}`}
      />
      {dark !== light && (
        <img
          src={dark}
          alt="Kamui Store"
          width={46}
          height={46}
          loading="lazy"
          decoding="async"
          data-testid="store-footer-logo-dark"
          className={`${imgClass} kamui-footer-logo--dark`}
        />
      )}
      <span className="kamui-brand__text">
        <span className="kamui-brand__name">
          KAMUI <span className="kamui-brand__accent">STORE</span>
        </span>
        <span className="kamui-brand__sub">كاموي ستور • حسابات باونتي راش</span>
      </span>
    </Link>
  );
}

/** Merchant-authored description HTML -- mirrors the Twig theme's
 *  `store.description|raw`. Falls back to the authentic Kamui Store Arabic
 *  description in dev preview or when demo Raed placeholder text is present.
 *  The Theme Editor's `kamui_footer_description` text beats all of these. */
function FooterDescription({ className, fs }: { className: string; fs: KamuiFooterSettings }) {
  const { store } = useTwilight();
  const isTestEnv = import.meta.env.MODE === 'test';

  if (fs.description) {
    return (
      <p
        data-testid="store-footer-desc"
        className={`store-footer__desc kamui-footer-desc--custom opacity-80 ${className}`}
      >
        {fs.description}
      </p>
    );
  }

  if (isTestEnv) {
    if (!store.description) return null;
    return (
      <div
        className={`store-footer__desc opacity-80 ${className}`}
        dangerouslySetInnerHTML={{ __html: store.description }}
      />
    );
  }

  if (import.meta.env.DEV || isDemoStoreDescription(store.description)) {
    return (
      <p className={`store-footer__desc opacity-80 ${className}`}>
        {KAMUI_FOOTER_DEFAULTS.description}
      </p>
    );
  }

  return (
    <div
      className={`store-footer__desc opacity-80 ${className}`}
      dangerouslySetInnerHTML={{ __html: store.description ?? '' }}
    />
  );
}

/** The store's contacts without WhatsApp, when the Kamui WhatsApp card already lists it. */
function contactsWithout(
  contacts: Record<string, string | undefined> | undefined,
  dropWhatsApp: boolean
) {
  if (!contacts || !dropWhatsApp) return contacts;
  const { whatsapp: _whatsapp, ...rest } = contacts;
  return rest;
}

/** The store's phone and email as one "Contact us: …" row under the description
 *  (`<salla-contacts>`'s compact `isHeader` layout, which shows only those two).
 *  Replaces demo Salla placeholders in dev preview with Kamui's WhatsApp card,
 *  which also shows once the merchant sets their own number in the Theme Editor. */
function FooterContacts({
  className,
  dark,
  fs,
}: {
  className: string;
  dark: boolean;
  fs: KamuiFooterSettings;
}) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // The web component fills its light DOM before React hydrates the footer, a hydration error.
  const isClient = useIsClient();
  const kamuiMode = useKamuiContactsMode();
  const showCard = kamuiMode || fs.whatsapp.custom;
  const showStore = !kamuiMode && (!!store.contacts?.phone || !!store.contacts?.email);
  const support = <FooterSupportInfo fs={fs} centered />;

  if (!showCard && !showStore && !fs.supportEmail && !fs.supportHours && !fs.supportNote) {
    return null;
  }

  return (
    <div className={`store-footer__contacts ${className}`}>
      {showCard && <KamuiWhatsAppContact fs={fs} compact dark={dark} />}
      {showStore && isClient && (
        <SallaContacts
          contacts={store.contacts}
          contactsTitle={t('blocks.footer.social', 'Contact us')}
          isHeader
        />
      )}
      {support}
    </div>
  );
}

/** The store's contacts (WhatsApp, mobile, phone, email, Telegram) as their own
 *  labeled column, one row per channel, as in Twig Raed's footer -- plus the
 *  Kamui WhatsApp card and the merchant's support details from the Theme Editor.
 *  Renders nothing when there is nothing to list, or in the account sheet,
 *  which lists them itself. */
function FooterContactsColumn({
  inSheet,
  dark,
  fs,
}: {
  inSheet: boolean;
  dark: boolean;
  fs: KamuiFooterSettings;
}) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  // See FooterContacts: the web component would fill its light DOM before hydration.
  const isClient = useIsClient();
  const kamuiMode = useKamuiContactsMode();
  const contacts = store.contacts as Record<string, string | undefined> | undefined;

  if (inSheet) return null;

  const showCard = kamuiMode || fs.whatsapp.custom;
  const listed = contactsWithout(contacts, showCard);
  const showStore = !kamuiMode && Object.values(listed ?? {}).some(Boolean);
  const hasSupport = !!(fs.supportEmail || fs.supportHours || fs.supportNote);
  if (!showCard && !showStore && !hasSupport) return null;

  return (
    <div className="store-footer__contact-list" data-testid="store-footer-contact">
      <h3 className={`mb-3 text-lg font-bold lg:mb-5 ${dark ? 'text-white' : 'text-gray-900'}`}>
        {t('blocks.footer.social', kamuiMode ? 'تواصل معنا' : 'Contact us')}
      </h3>
      {showCard && <KamuiWhatsAppContact fs={fs} dark={dark} />}
      {showStore && isClient && <SallaContacts contacts={listed ?? {}} hideTitle />}
      <FooterSupportInfo fs={fs} />
    </div>
  );
}

/** Centered layout: logo, description, contacts, social, footer menu, trust
 *  badges and app buttons stacked as one centered column. */
function FooterCenteredBody({
  inSheet,
  isDark,
  fs,
}: {
  inSheet: boolean;
  isDark: boolean;
  fs: KamuiFooterSettings;
}) {
  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
      {fs.show.about && (
        <>
          <FooterLogo className="" fs={fs} />
          <FooterDescription className="" fs={fs} />
        </>
      )}
      {fs.show.contact && <FooterContacts className="" dark={isDark} fs={fs} />}
      <FooterSocial fs={fs} />

      <FooterLinksMenu
        inSheet={inSheet}
        className="store-footer__menu store-footer__menu--inline"
        dark={isDark}
        hidden={!fs.show.links}
      />

      {fs.show.payments && <FooterTrust dark={isDark} centered />}

      {fs.show.apps && <FooterApps className="flex flex-col items-center gap-3" />}
    </div>
  );
}

/** Columns layout: brand (logo / description / social / trust), the footer menu
 *  and the store's contacts as labeled columns, and the app buttons, side by side.
 *  At `lg` they share one row: the brand two shares, each other column one.
 *  The three main columns render in the merchant's `kamui_footer_order`. */
function FooterColumnsBody({
  inSheet,
  isDark,
  fs,
}: {
  inSheet: boolean;
  isDark: boolean;
  fs: KamuiFooterSettings;
}) {
  const { t } = useTranslation();
  const showBrand = fs.show.about || fs.show.social || fs.show.payments;

  const columns: Record<FooterSection, ReactNode> = {
    about: showBrand ? (
      <div
        key="about"
        className="store-footer__brand rtl:lg:pl-16 ltr:lg:pr-16 sm:col-span-2"
        data-testid="store-footer-brand"
      >
        {fs.show.about && (
          <>
            <FooterLogo className="mb-5" fs={fs} />
            <FooterDescription className="max-w-sm leading-6 my-5" fs={fs} />
          </>
        )}
        <FooterSocial fs={fs} className="block mb-6" />
        {fs.show.payments && <FooterTrust dark={isDark} centered={false} />}
      </div>
    ) : null,
    links: (
      <FooterLinksMenu
        key="links"
        inSheet={inSheet}
        className="store-footer__menu store-footer__menu--stacked"
        heading={t('blocks.footer.important_links', 'Important links')}
        dark={isDark}
        hidden={!fs.show.links}
      />
    ),
    contact: fs.show.contact ? (
      <FooterContactsColumn key="contact" inSheet={inSheet} dark={isDark} fs={fs} />
    ) : null,
  };

  return (
    <div className="container grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:gap-16">
      {fs.order.map((section) => columns[section])}

      {fs.show.apps && <FooterApps className="" />}
    </div>
  );
}

export interface FooterProps {
  /**
   * Renders as a plain `<div>` (no second `<footer>` landmark) with the
   * `footer:start` / `footer:end` hook slots skipped -- for a theme that
   * repeats these widgets somewhere other than the page's own footer (a
   * mobile sheet, for example) rather than rendering the real page footer a
   * second time.
   */
  inSheet?: boolean;
}

/**
 * Storefront footer.
 *
 * Fork of the engine `Footer` -- same markup and data, except the columns layout:
 * the store's contacts get their own "Contact us" column (one row per channel)
 * instead of a lone phone / email row under the description, and the "Important
 * links" column hides when the footer menu is empty. Every Kamui part is driven
 * by the footer Theme Editor settings (`lib/theme/kamuiFooterSettings.ts`):
 * description, logos, WhatsApp / support details, social links, colours,
 * section visibility and column order. Upgrade notes: `FORKS.md`.
 */
export function Footer({ inSheet = false }: FooterProps = {}) {
  const { store, theme } = useTwilight();
  const { t, locale } = useTranslation();
  const year = new Date().getFullYear();
  const isTestEnv = import.meta.env.MODE === 'test';
  const fs = readFooterSettings(theme?.settings as Record<string, unknown> | undefined, locale);
  const isCentered = fs.layout === 'centered';
  const isDark = fs.isDark;
  const { style, data } = footerRootAttributes(fs);
  const displayStoreName =
    !isTestEnv && (import.meta.env.DEV || !store.name || /raed|رائد/i.test(store.name))
      ? 'كاموي ستور | Kamui Store'
      : store.name;

  const Root = inSheet ? 'div' : 'footer';

  return (
    <Root
      className={`store-footer store-footer--${isCentered ? 'centered' : 'columns'}${
        inSheet ? ' store-footer--sheet' : ''
      } relative mt-8 sm:mt-16 ${isDark ? 'bg-[#0E0F0F] text-white' : 'bg-[#F4F7F2] text-gray-600'}`}
      style={Object.keys(style).length ? (style as CSSProperties) : undefined}
      {...data}
      suppressHydrationWarning
    >
      {!inSheet && <HookSlot name="footer:start" />}

      <div
        aria-label="footer"
        className={`store-footer__inner border-b py-8 lg:py-16 ${
          isDark ? 'bg-[#1D1F1F] border-dashed border-white/10' : 'bg-transparent border-gray-200'
        }`}
      >
        {isCentered ? (
          <FooterCenteredBody inSheet={inSheet} isDark={isDark} fs={fs} />
        ) : (
          <FooterColumnsBody inSheet={inSheet} isDark={isDark} fs={fs} />
        )}
      </div>

      <div className="store-footer__bottom container md:flex items-center justify-between gap-4 py-4 lg:py-7 text-center">
        <span className={`text-sm copyright-text ${isDark ? 'text-gray-400' : 'text-gray-700'}`}>
          <HookSlot
            name="copyright"
            context={{ storeName: displayStoreName }}
            fallback={
              <>
                {t('blocks.footer.copyright', 'All rights reserved')}{' '}
                <Link to="/" className="transition-opacity hover:opacity-75 hover:text-primary">
                  {displayStoreName}
                </Link>{' '}
                © {year}
                <MadeWithSalla className="ms-2" />
              </>
            }
          />
        </span>

        {fs.show.payments && <SallaPayments />}
      </div>

      {!inSheet && <HookSlot name="footer:end" />}
    </Root>
  );
}
