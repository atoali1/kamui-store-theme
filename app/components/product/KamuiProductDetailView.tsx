import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import {
  useMagnetic,
  useMotionIntensity,
} from '../../hooks/useMotionSystem';
import { allowsMotion } from '../../lib/motion/tokens';
import { flyProductToCart } from '../../lib/motion/flyToCart';
import { AnimatedNumber } from '../common/AnimatedNumber';
import {
  getKamuiProductThumb,
  KAMUI_EX_CHARACTERS,
  KAMUI_ICONS,
  KAMUI_STORE_CONTACT,
} from '../home/kamui/kamuiAssets';
import {
  KAMUI_ALL_DEV_PRODUCTS,
  type KamuiDevFixtureProduct,
} from '../home/kamui/kamuiDevFixtures';
import { KamuiProductRail } from '../home/kamui/KamuiProductRail';
import { useKamuiProductSettings } from '../../hooks/useKamuiProductSettings';
import {
  cardAttrs,
  pdpAttrs,
  priceAttrs,
} from '../../lib/theme/kamuiProductSettings';

export interface KamuiProductDetailViewProps {
  product: KamuiDevFixtureProduct;
}

function AccordionChevron() {
  return (
    <svg
      className="kamui-pdp-accordion__chevron"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export interface KamuiPurchaseInstructionsProps {
  /** When true, collapses neatly into an accordion on mobile (<1024px) while staying always open on desktop. */
  collapsible?: boolean;
  open?: boolean;
  onToggle?: () => void;
}

/**
 * Shared purchase instructions card — reusable on both dev OPBR product details
 * and production Salla product pages.
 */
export function KamuiPurchaseInstructions({
  collapsible = false,
  open = true,
  onToggle,
}: KamuiPurchaseInstructionsProps = {}) {
  const listContent = (
    <ul className="kamui-instructions__list">
      <li>
        <strong>توافق نظام التشغيل (Android / iOS):</strong> الجواهر (Rainbow Diamonds) لا تنتقل عند التحويل بين أندرويد وآيفون — احرص على اختيار النظام المطابق لجهازك قبل إتمام الطلب.
      </li>
      <li>
        <strong>طريقة النقل عبر Transfer ID:</strong> يتم تسليم بيانات النقل (Transfer ID وكلمة المرور) لتسجيل الدخول في اللعبة، ويُنصح بربط الحساب وتأمينه فور الاستلام.
      </li>
      <li>
        <strong>الدعم والاستفسارات عبر واتساب:</strong> للاستفسار عن مواصفات الحساب أو طرق الدفع المتاحة قبل الشراء، تواصل معنا مباشرة عبر{' '}
        <a
          href={KAMUI_STORE_CONTACT.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="kamui-instructions__wa-link"
        >
          واتساب <bdi dir="ltr">{KAMUI_STORE_CONTACT.whatsappDisplay}</bdi>
        </a>
        .
      </li>
    </ul>
  );

  return (
    <section
      className={`kamui-instructions${collapsible ? ` kamui-pdp-accordion${open ? ' is-open' : ''}` : ''}`}
      aria-label="تعليمات هامة قبل الشراء"
    >
      {collapsible && (
        <button
          type="button"
          className="kamui-pdp-accordion__trigger"
          aria-expanded={open}
          aria-controls="kamui-pdp-guide-body"
          onClick={onToggle}
        >
          <span className="kamui-pdp-accordion__trigger-start">
            <span className="kamui-instructions__icon" aria-hidden="true">
              ⚡
            </span>
            <span className="kamui-pdp-accordion__title">تعليمات هامة قبل الشراء</span>
          </span>
          <AccordionChevron />
        </button>
      )}

      <div className="kamui-instructions__head">
        <span className="kamui-instructions__icon" aria-hidden="true">
          ⚡
        </span>
        <h2>تعليمات هامة قبل الشراء</h2>
      </div>

      {collapsible ? (
        <div
          id="kamui-pdp-guide-body"
          className={`kamui-pdp-collapsible__body${open ? ' is-open' : ''}`}
        >
          <div className="kamui-pdp-collapsible__inner kamui-pdp-accordion__content">
            {listContent}
          </div>
        </div>
      ) : (
        listContent
      )}
    </section>
  );
}

/**
 * Complete redesigned OPBR Product Details Page showcasing:
 * - Interactive gallery with hover zoom + fullscreen lightbox
 * - Dynamic purchasable variants (Android/iOS, image-based EX selectors, delivery dropdown)
 *   strictly separated from read-only Account Specifications
 * - Visual EX character collection using supplied character artwork
 * - Rounded Kamui gradient purchase button + sticky mobile buy bar
 * - Important purchase instructions & related accounts carousel
 *
 * Follows the same Theme Editor settings as Salla's product page
 * (`lib/theme/kamuiProductSettings.ts`): breadcrumbs, wishlist, SKU, specs and
 * their layout, options layout, purchase instructions, related rail (title and
 * count), the sticky mobile bar (`sticky_add_to_cart`) and its style, the gallery
 * image fit (`slider_background_size`), and the price / discount / card looks.
 */
export function KamuiProductDetailView({ product }: KamuiProductDetailViewProps) {
  const { isDark } = useKamuiTheme();
  const { card, price, pdp } = useKamuiProductSettings();
  const rootAttrs = {
    ...cardAttrs(card, price),
    ...pdpAttrs(pdp),
    ...priceAttrs(price),
    ...(pdp.galleryFit === 'cover' ? { 'data-kamui-gallery-fit': 'cover' } : {}),
  };
  const intensity = useMotionIntensity();
  const buyBtnRef = useMagnetic(intensity, 0.16) as RefObject<HTMLButtonElement>;
  const mediaRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const [activeImg, setActiveImg] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  // Mobile-only expandable accordion states (always expanded on desktop >=1024px via CSS)
  const [mobileSpecsOpen, setMobileSpecsOpen] = useState(false);
  const [mobileRosterOpen, setMobileRosterOpen] = useState(false);
  const [mobileGuideOpen, setMobileGuideOpen] = useState(false);
  // Signature Interaction #1: Precision Optical Loupe (2.2x floating lens)
  const [loupe, setLoupe] = useState<{ active: boolean; x: number; y: number; px: number; py: number }>({
    active: false,
    x: 50,
    y: 50,
    px: 0,
    py: 0,
  });

  // Purchasable variants state (initialized to first available platform)
  const defaultPlatform =
    product.variants.platforms.find((p) => p.stock > 0)?.os ??
    product.variants.platforms[0]?.os ??
    product.specs.os;
  const [selectedOs, setSelectedOs] = useState(defaultPlatform);

  const defaultChar =
    product.variants.starterCharacters?.find((c) => c.available)?.exId ??
    product.variants.starterCharacters?.[0]?.exId ??
    null;
  const [selectedChar, setSelectedChar] = useState<string | null>(defaultChar);

  const [selectedDeliveryId, setSelectedDeliveryId] = useState(
    product.variants.deliveryPlans[0]?.id ?? 'instant'
  );
  const [addedToCart, setAddedToCart] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  // Reset state on product navigation
  useEffect(() => {
    setActiveImg(0);
    setZoomed(false);
    setLightboxOpen(false);
    setSelectedOs(
      product.variants.platforms.find((p) => p.stock > 0)?.os ??
        product.variants.platforms[0]?.os ??
        product.specs.os
    );
    setSelectedChar(
      product.variants.starterCharacters?.find((c) => c.available)?.exId ??
        product.variants.starterCharacters?.[0]?.exId ??
        null
    );
    setSelectedDeliveryId(product.variants.deliveryPlans[0]?.id ?? 'instant');
    setAddedToCart(false);
    setShowStickyBar(false);
    setMobileSpecsOpen(false);
    setMobileRosterOpen(false);
    setMobileGuideOpen(false);
  }, [product]);

  // Show mobile sticky buy bar only after primary actions scroll above viewport
  useEffect(() => {
    const target = actionsRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [product.id]);

  // Close fullscreen lightbox on Escape
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight')
        setActiveImg((i) => (i + 1) % product.gallery.length);
      if (e.key === 'ArrowLeft')
        setActiveImg((i) => (i - 1 + product.gallery.length) % product.gallery.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, product.gallery.length]);

  const activePlatform = useMemo(
    () =>
      product.variants.platforms.find((p) => p.os === selectedOs) ??
      product.variants.platforms[0],
    [product.variants.platforms, selectedOs]
  );

  const activeStarter = useMemo(
    () => product.variants.starterCharacters?.find((c) => c.exId === selectedChar),
    [product.variants.starterCharacters, selectedChar]
  );

  const activeDelivery = useMemo(
    () =>
      product.variants.deliveryPlans.find((d) => d.id === selectedDeliveryId) ??
      product.variants.deliveryPlans[0],
    [product.variants.deliveryPlans, selectedDeliveryId]
  );

  const finalPrice =
    product.price +
    (activePlatform?.priceDelta ?? 0) +
    (activeStarter?.priceDelta ?? 0) +
    (activeDelivery?.priceDelta ?? 0);

  const discountPct =
    product.regularPrice && product.regularPrice > finalPrice
      ? Math.round(((product.regularPrice - finalPrice) / product.regularPrice) * 100)
      : null;

  const currentStock = activePlatform?.stock ?? product.stockCount;
  const isAvailable = currentStock > 0 && product.availability !== 'out_of_stock';
  const liveSku = activePlatform?.sku ?? product.sku;

  const includedExDetails = useMemo(
    () =>
      product.specs.exCharacters
        .map((id) => KAMUI_EX_CHARACTERS.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [product.specs.exCharacters]
  );

  const resolvedGallery = useMemo(
    () => product.gallery.map((src) => getKamuiProductThumb(src, isDark)),
    [product.gallery, isDark]
  );
  const activeImageSrc =
    resolvedGallery[activeImg] ?? getKamuiProductThumb(product.image, isDark);

  const handleBuy = () => {
    if (!isAvailable) return;
    flyProductToCart(mediaRef.current, activeImageSrc, intensity);
    setAddedToCart(true);
    window.setTimeout(() => setAddedToCart(false), 2200);
  };

  const handleLoupeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || zoomed || !allowsMotion(intensity, 'balanced')) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    setLoupe({
      active: true,
      x: (px / Math.max(1, r.width)) * 100,
      y: (py / Math.max(1, r.height)) * 100,
      px,
      py,
    });
  };

  return (
    <div className="kamui-pdp" {...rootAttrs}>
      {/* Compact Mobile Top Back Bar */}
      <div className="kamui-pdp-topbar lg:hidden">
        <button
          type="button"
          className="kamui-pdp-topbar__back"
          aria-label="رجوع"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = '/products';
            }
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 5l7 7-7 7" />
          </svg>
        </button>
        <span className="kamui-pdp-topbar__title">{product.name}</span>
        <Link to="/cart" className="kamui-pdp-topbar__cart" aria-label="سلة المشتريات">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </Link>
      </div>

      <div className="kamui-container">
        {/* Breadcrumb (`product_show_breadcrumbs`) */}
        {pdp.showBreadcrumbs && (
          <nav className="kamui-breadcrumb" aria-label="مسار التنقل">
            <Link to="/">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <Link to="/products">حسابات باونتي راش</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{product.name}</span>
          </nav>
        )}

        {/* Main 2-column Product Stage */}
        <div className="kamui-pdp__grid">
          {/* Gallery Column */}
          <div className="kamui-pdp__gallery">
            <div
              ref={mediaRef}
              className={`kamui-pdp__main-media${zoomed ? ' is-zoomed' : ''}`}
              style={{ viewTransitionName: `kamui-prod-${product.id}` } as React.CSSProperties}
              onClick={() => setZoomed((z) => !z)}
              onPointerMove={handleLoupeMove}
              onPointerLeave={() => setLoupe((l) => ({ ...l, active: false }))}
              role="button"
              tabIndex={0}
              aria-label="تكبير الصورة"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setZoomed((z) => !z);
                }
              }}
            >
              {discountPct && (
                <span className="kamui-pdp__discount-pill">خصم {discountPct}%</span>
              )}
              <img
                src={activeImageSrc}
                alt={product.name}
                className="kamui-pdp__main-img"
              />
              {/* Signature Interaction #1: Precision 2.2x Optical Loupe Lens */}
              {loupe.active && !zoomed && (
                <div
                  className="kamui-loupe"
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${loupe.px - 74}px, ${loupe.py - 74}px, 0)`,
                    backgroundImage: `url(${activeImageSrc})`,
                    backgroundPosition: `${loupe.x}% ${loupe.y}%`,
                  }}
                />
              )}
              <button
                type="button"
                className="kamui-pdp__fullscreen-btn"
                aria-label="عرض بملء الشاشة"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" width="18" height="18">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
                <span>ملء الشاشة</span>
              </button>
            </div>

            {resolvedGallery.length > 1 && (
              <div className="kamui-pdp__thumbs">
                {resolvedGallery.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`kamui-pdp__thumb${idx === activeImg ? ' is-active' : ''}`}
                    onClick={() => {
                      setActiveImg(idx);
                      setZoomed(false);
                    }}
                    aria-label={`صورة ${idx + 1}`}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Buy Box & Variants Column */}
          <div className="kamui-pdp__buybox">
            <div className="kamui-pdp__status-row">
              <span
                className={`kamui-stock-pill${
                  !isAvailable
                    ? ' is-out'
                    : currentStock <= 2
                      ? ' is-low'
                      : ' is-in'
                }`}
              >
                <span className="kamui-stock-pill__dot" aria-hidden="true" />
                {!isAvailable
                  ? 'نفذت الكمية'
                  : currentStock <= 2
                    ? `متبقي ${currentStock} فقط — اطلب الآن`
                    : `متوفر الآن (${currentStock} متاح)`}
              </span>
              {pdp.showSku && (
                <span className="kamui-sku-chip">
                  <bdi dir="ltr">SKU: {liveSku}</bdi>
                </span>
              )}
            </div>

            <h1 className="kamui-pdp__title">{product.name}</h1>
            <p className="kamui-pdp__subtitle">{product.subtitle}</p>

            {/* Dynamic Animated Price Display */}
            <div className="kamui-pdp__price-box">
              <span className="kamui-pdp__price">
                <AnimatedNumber value={finalPrice} /> <small>ر.س</small>
              </span>
              {product.regularPrice && product.regularPrice > finalPrice && (
                <>
                  <span className="kamui-pdp__old-price">
                    {product.regularPrice.toLocaleString('ar-SA')} ر.س
                  </span>
                  <span className="kamui-pdp__savings-pill">
                    وفر {(product.regularPrice - finalPrice).toLocaleString('ar-SA')} ر.س
                  </span>
                </>
              )}
              <span className="kamui-pdp__tax-note">
                حساب رقمي للعبة <bdi dir="ltr">One Piece Bounty Rush</bdi> • نقل عبر <bdi dir="ltr">Transfer ID</bdi>
              </span>
            </div>

            {/* Compact Mobile Account Highlights Strip (immediate OPBR value summary before variants) */}
            {pdp.showSpecs && (
            <div
              className="kamui-pdp__quick-specs lg:hidden"
              aria-label="ملخص مواصفات الحساب الأساسية"
            >
              <div className="kamui-pdp__quick-chip">
                <span className="kamui-pdp__quick-chip-icon" aria-hidden="true">
                  <img src={KAMUI_ICONS.diamond} alt="" width={18} height={18} />
                </span>
                <span className="kamui-pdp__quick-chip-body">
                  <span className="kamui-pdp__quick-chip-label">الجواهر</span>
                  <strong className="kamui-pdp__quick-chip-val">
                    {product.specs.diamonds.toLocaleString('ar-SA')}
                  </strong>
                </span>
              </div>

              <div className="kamui-pdp__quick-chip">
                <span className="kamui-pdp__quick-chip-icon" aria-hidden="true">
                  <img src={KAMUI_ICONS.fragment} alt="" width={18} height={18} />
                </span>
                <span className="kamui-pdp__quick-chip-body">
                  <span className="kamui-pdp__quick-chip-label">الأحجار الذهبية</span>
                  <strong className="kamui-pdp__quick-chip-val">
                    {product.specs.fragments.toLocaleString('ar-SA')}
                  </strong>
                </span>
              </div>

              <div className="kamui-pdp__quick-chip">
                <span className="kamui-pdp__quick-chip-icon" aria-hidden="true">
                  EX
                </span>
                <span className="kamui-pdp__quick-chip-body">
                  <span className="kamui-pdp__quick-chip-label">شخصيات الإكستريم</span>
                  <strong className="kamui-pdp__quick-chip-val">
                    <bdi dir="ltr">{product.specs.exCount} EX</bdi>
                  </strong>
                </span>
              </div>

              <div className="kamui-pdp__quick-chip">
                <span className="kamui-pdp__quick-chip-icon" aria-hidden="true">
                  ★
                </span>
                <span className="kamui-pdp__quick-chip-body">
                  <span className="kamui-pdp__quick-chip-label">رتبة الحساب</span>
                  <strong className="kamui-pdp__quick-chip-val">
                    <bdi dir="ltr">Rank {product.specs.rank}</bdi>
                  </strong>
                </span>
              </div>
            </div>
            )}

            {/* Purchasable Variant 1: Platform (Android / iOS) */}
            <div className="kamui-option-block">
              <div className="kamui-option-block__head">
                <label>اختر نظام جهازك (خيار الشراء)</label>
                <span className="kamui-option-block__val">
                  {activePlatform?.label}
                </span>
              </div>
              <div className="kamui-platform-variants">
                {product.variants.platforms.map((plat) => {
                  const unavailable = plat.stock <= 0;
                  const active = plat.os === selectedOs;
                  return (
                    <button
                      key={plat.os}
                      type="button"
                      disabled={unavailable}
                      aria-pressed={active}
                      className={`kamui-variant-btn${active ? ' is-selected' : ''}${unavailable ? ' is-unavailable' : ''}`}
                      onClick={() => !unavailable && setSelectedOs(plat.os)}
                    >
                      <span className="kamui-variant-btn__title">
                        {plat.os === 'android' ? (
                          <span className="inline-flex items-center gap-1.5">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="#10b981" aria-hidden="true">
                              <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 00-8.94 0L5.65 5.67c-.19-.29-.58-.38-.87-.2-.28.18-.37.54-.22.83L6.4 9.48A10.78 10.78 0 001 18h22a10.78 10.78 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
                            </svg>
                            <span>Android</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.08-.52 2.72-1.3z" />
                            </svg>
                            <span>iPhone / iOS</span>
                          </span>
                        )}
                      </span>
                      <span className="kamui-variant-btn__meta">
                        {unavailable ? (
                          'غير متوفر حالياً'
                        ) : plat.priceDelta === 0 ? (
                          `متاح (${plat.stock})`
                        ) : (
                          <>
                            <bdi dir="ltr">{`${plat.priceDelta > 0 ? '+' : ''}${plat.priceDelta}`}</bdi> ر.س
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Purchasable Variant 2: Image-based EX Character Selector (if applicable) */}
            {product.variants.starterCharacters && product.variants.starterCharacters.length > 0 && (
              <div className="kamui-option-block">
                <div className="kamui-option-block__head">
                  <label>اختر باقة الشخصية الإضافية (EX)</label>
                  <span className="kamui-option-block__val">{activeStarter?.nameAr}</span>
                </div>
                <div className="kamui-char-variants">
                  {product.variants.starterCharacters.map((opt) => {
                    const ch = KAMUI_EX_CHARACTERS.find((c) => c.id === opt.exId);
                    const active = opt.exId === selectedChar;
                    return (
                      <button
                        key={opt.exId}
                        type="button"
                        disabled={!opt.available}
                        aria-pressed={active}
                        className={`kamui-char-opt${active ? ' is-selected' : ''}${!opt.available ? ' is-unavailable' : ''}`}
                        onClick={() => opt.available && setSelectedChar(opt.exId)}
                      >
                        {ch && <img src={ch.image} alt={opt.nameAr} width={56} height={56} />}
                        <span className="kamui-char-opt__name">{opt.nameAr}</span>
                        <span className="kamui-char-opt__delta">
                          {!opt.available ? (
                            'نفذت'
                          ) : opt.priceDelta === 0 ? (
                            'مشمول'
                          ) : (
                            <>
                              <bdi dir="ltr">+{opt.priceDelta}</bdi> ر.س
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Purchasable Variant 3: Delivery & Assistance Dropdown */}
            <div className="kamui-option-block">
              <div className="kamui-option-block__head">
                <label htmlFor="kamui-delivery-plan">خيارات التسليم والمساعدة</label>
              </div>
              <select
                id="kamui-delivery-plan"
                className="kamui-select-field"
                value={selectedDeliveryId}
                onChange={(e) => setSelectedDeliveryId(e.target.value)}
              >
                {product.variants.deliveryPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Purchase Actions (Preserved Kamui Charcoal -> Crimson Gradient) */}
            <div ref={actionsRef} className="kamui-pdp__actions">
              <button
                ref={buyBtnRef}
                type="button"
                disabled={!isAvailable}
                className={`kamui-pdp__buy-btn kamui-morph-btn kamui-magnetic${addedToCart ? ' is-added' : ''}${!isAvailable ? ' is-disabled' : ''}`}
                onClick={handleBuy}
              >
                {!isAvailable
                  ? 'نفذت الكمية — أعلمني عند التوفر'
                  : addedToCart
                    ? 'تمت الإضافة إلى السلة ✓'
                    : `أضف إلى السلة • ${finalPrice.toLocaleString('ar-SA')} ر.س`}
              </button>

              {pdp.showWishlist && (
                <button
                  type="button"
                  className={`kamui-pdp__wish-btn kamui-heart-btn${wishlisted ? ' is-liked' : ''}`}
                  aria-label="إضافة للمفضلة"
                  aria-pressed={wishlisted}
                  onClick={() => setWishlisted((v) => !v)}
                >
                  <svg viewBox="0 0 24 24" fill={wishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>
              )}
            </div>

            {/* Authentic OPBR Account & Support Strip */}
            <div className="kamui-pdp__trust-strip" aria-label="معلومات الحساب والدعم">
              <span className="kamui-pdp__trust-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="14" height="14" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>نقل عبر <bdi dir="ltr">Transfer ID</bdi></span>
              </span>
              <span className="kamui-pdp__trust-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="14" height="14" aria-hidden="true">
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <line x1="12" y1="18" x2="12.01" y2="18" />
                </svg>
                <span>محدد لنظام جهازك</span>
              </span>
              <span className="kamui-pdp__trust-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="14" height="14" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span>دعم مستمر عبر واتساب</span>
              </span>
            </div>

            {/* Authentic Kamui Store WhatsApp Payment & Support Guidance */}
            <div className="kamui-pdp__whatsapp-support" aria-label="الدفع والتواصل عبر واتساب">
              <div className="kamui-pdp__whatsapp-copy">
                <span className="kamui-pdp__whatsapp-title">
                  لمزيد من طرق الدفع أو الاستفسارات، تواصل معنا عبر واتساب:
                </span>
                <a
                  href={KAMUI_STORE_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kamui-pdp__whatsapp-btn"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="17" height="17" aria-hidden="true">
                    <path d="M20.52 3.48A11.82 11.82 0 0 0 12.04 0C5.48 0 .14 5.34.14 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.71 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.43-8.42zM12.04 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.46-4.44 9.9-9.88 9.9zm5.42-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                  </svg>
                  <bdi dir="ltr">{KAMUI_STORE_CONTACT.whatsappDisplay}</bdi>
                </a>
              </div>
            </div>

            {/* Important Purchase Instructions (Accordion on mobile, always open on desktop) */}
            {pdp.showInstructions && (
              <KamuiPurchaseInstructions
                collapsible
                open={mobileGuideOpen}
                onToggle={() => setMobileGuideOpen((v) => !v)}
              />
            )}
          </div>

          {/* Account Specifications (Read-Only Attributes — collapsible on mobile, always open on desktop) */}
          {pdp.showSpecs && (
          <section
            className={`kamui-specs-card kamui-pdp-accordion${mobileSpecsOpen ? ' is-open' : ''}`}
            aria-label="مواصفات الحساب"
          >
            <button
              type="button"
              className="kamui-pdp-accordion__trigger"
              aria-expanded={mobileSpecsOpen}
              aria-controls="kamui-pdp-specs-body"
              onClick={() => setMobileSpecsOpen((v) => !v)}
            >
              <span className="kamui-pdp-accordion__trigger-start">
                <span className="kamui-pdp-accordion__title">مواصفات الحساب التفصيلية</span>
                <span className="kamui-pdp-accordion__meta">9 مواصفات</span>
              </span>
              <AccordionChevron />
            </button>

            <h2 className="kamui-specs-card__title">مواصفات الحساب التفصيلية</h2>
            <div
              id="kamui-pdp-specs-body"
              className={`kamui-pdp-collapsible__body${mobileSpecsOpen ? ' is-open' : ''}`}
            >
              <div className="kamui-pdp-collapsible__inner kamui-pdp-accordion__content">
                <div className="kamui-specs-grid">
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">نظام التشغيل</span>
                    <strong className="kamui-spec-box__val">
                      {product.specs.os === 'android' ? 'Android أندرويد' : 'iOS آيفون'}
                    </strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">
                      <img src={KAMUI_ICONS.diamond} alt="" width={15} height={15} /> الجواهر
                    </span>
                    <strong className="kamui-spec-box__val">
                      {product.specs.diamonds.toLocaleString('ar-SA')}
                    </strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">
                      <img src={KAMUI_ICONS.fragment} alt="" width={15} height={15} /> الأحجار الذهبية
                    </span>
                    <strong className="kamui-spec-box__val">
                      {product.specs.fragments.toLocaleString('ar-SA')}
                    </strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">شخصيات EX</span>
                    <strong className="kamui-spec-box__val">{product.specs.exCount} EX</strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">شخصيات BF</span>
                    <strong className="kamui-spec-box__val">{product.specs.bfCount} BF</strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">رتبة الحساب</span>
                    <strong className="kamui-spec-box__val">Rank {product.specs.rank}</strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">نسبة الدعم</span>
                    <strong className="kamui-spec-box__val">{product.specs.supportPercent}%</strong>
                  </div>
                  <div className="kamui-spec-box">
                    <span className="kamui-spec-box__label">هايبر بوست</span>
                    <strong className="kamui-spec-box__val">{product.specs.hyperBoost}</strong>
                  </div>
                  <div className="kamui-spec-box kamui-spec-box--wide">
                    <span className="kamui-spec-box__label">طريقة التسليم</span>
                    <strong className="kamui-spec-box__val">{product.specs.transferMethod}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
          )}
        </div>

        {/* Visual Character Collection (Accordion on mobile, always open on desktop) */}
        {includedExDetails.length > 0 && (
          <section
            className={`kamui-char-collection kamui-pdp-accordion${mobileRosterOpen ? ' is-open' : ''}`}
            aria-label="شخصيات الإكستريم داخل الحساب"
          >
            <button
              type="button"
              className="kamui-pdp-accordion__trigger"
              aria-expanded={mobileRosterOpen}
              aria-controls="kamui-pdp-roster-body"
              onClick={() => setMobileRosterOpen((v) => !v)}
            >
              <span className="kamui-pdp-accordion__trigger-start">
                <span className="kamui-pdp-accordion__title">شخصيات الإكستريم المتوفرة بالحساب</span>
                <span className="kamui-pdp-accordion__meta">
                  <bdi dir="ltr">{includedExDetails.length} EX</bdi>
                </span>
              </span>
              <AccordionChevron />
            </button>

            <div className="kamui-char-collection__head">
              <div className="kamui-rail__title-wrap">
                <span className="kamui-rail__accent-bar" aria-hidden="true" />
                <h2>شخصيات الإكستريم المتوفرة بالحساب ({includedExDetails.length})</h2>
              </div>
              <span className="kamui-char-collection__hint">اضغط على أي شخصية لتصفح الحسابات المشابهة</span>
            </div>

            <div
              id="kamui-pdp-roster-body"
              className={`kamui-pdp-collapsible__body${mobileRosterOpen ? ' is-open' : ''}`}
            >
              <div className="kamui-pdp-collapsible__inner kamui-pdp-accordion__content">
                <div className="kamui-char-collection__grid">
                  {includedExDetails.map((ch) => (
                    <Link
                      key={ch.id}
                      to={`/products?exChar=${ch.id}`}
                      className="kamui-char-collection__tile"
                      title={ch.nameAr}
                    >
                      <img src={ch.image} alt={ch.nameAr} width={96} height={96} loading="lazy" />
                      <span>{ch.nameAr}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Related Accounts Carousel (`kamui_related_*`) */}
      {pdp.related && (
        <div className="mt-8">
          <KamuiProductRail
            title={pdp.relatedTitle || 'حسابات مشابهة قد تعجبك'}
            source="selected"
            limit={pdp.relatedLimit ?? 10}
          />
        </div>
      )}

      {/* Sticky Mobile Purchase Bar (IntersectionObserver-gated, `sticky_add_to_cart`) */}
      {pdp.stickyBarDefaultOn && (
      <div
        className={`kamui-mobile-buy-bar lg:hidden${showStickyBar ? ' is-shown' : ''}`}
        aria-hidden={!showStickyBar}
      >
        <div className="kamui-mobile-buy-bar__price">
          <small>
            السعر الإجمالي • <bdi dir="ltr">{selectedOs === 'android' ? 'Android' : 'iOS'}</bdi>
          </small>
          <strong>{finalPrice.toLocaleString('ar-SA')} ر.س</strong>
        </div>
        <button
          type="button"
          disabled={!isAvailable}
          tabIndex={showStickyBar ? 0 : -1}
          className={`kamui-pdp__buy-btn${addedToCart ? ' is-added' : ''}`}
          onClick={handleBuy}
        >
          {!isAvailable ? 'نفذت الكمية' : addedToCart ? 'تمت الإضافة ✓' : 'أضف إلى السلة'}
        </button>
      </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="kamui-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة الصورة بملء الشاشة"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="kamui-lightbox__close"
            aria-label="إغلاق"
            onClick={() => setLightboxOpen(false)}
          >
            ✕
          </button>
          <img
            src={activeImageSrc}
            alt={product.name}
            className="kamui-lightbox__img"
            onClick={(e) => e.stopPropagation()}
          />
          {product.gallery.length > 1 && (
            <div className="kamui-lightbox__nav" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() =>
                  setActiveImg((i) => (i - 1 + product.gallery.length) % product.gallery.length)
                }
              >
                السابق
              </button>
              <span>
                {activeImg + 1} / {product.gallery.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveImg((i) => (i + 1) % product.gallery.length)}
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { KAMUI_ALL_DEV_PRODUCTS };
