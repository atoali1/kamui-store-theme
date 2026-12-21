import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import {
  getKamuiProductThumb,
  KAMUI_EX_CHARACTERS,
  KAMUI_ICONS,
} from '../home/kamui/kamuiAssets';
import type { KamuiDevFixtureProduct } from '../home/kamui/kamuiDevFixtures';
import { flyProductToCart } from '../../lib/motion/flyToCart';
import { useKamuiTheme } from '../../hooks/useKamuiTheme';
import { useMotionIntensity } from '../../hooks/useMotionSystem';
import { AnimatedNumber } from './AnimatedNumber';

export interface KamuiQuickPeekModalProps {
  product: KamuiDevFixtureProduct | null;
  onClose: () => void;
}

/**
 * Signature Interaction #2 — Account Quick-Peek Inspector.
 * Morphs open a frosted-glass X-Ray drawer showing exact OPBR account specs,
 * included EX character roster thumbnails, platform selection, dynamic price,
 * and instant parabolic Fly-to-Cart without losing catalog scroll position.
 */
export function KamuiQuickPeekModal({ product, onClose }: KamuiQuickPeekModalProps) {
  const { isDark } = useKamuiTheme();
  const intensity = useMotionIntensity();
  const imgRef = useRef<HTMLImageElement>(null);
  const [selectedOs, setSelectedOs] = useState<'android' | 'ios'>('android');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    const avail =
      product.variants.platforms.find((p) => p.stock > 0)?.os ??
      product.specs.os;
    setSelectedOs(avail);
    setAdded(false);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  const activePlatform = useMemo(
    () => product?.variants.platforms.find((p) => p.os === selectedOs),
    [product, selectedOs]
  );

  const roster = useMemo(() => {
    if (!product) return [];
    return product.specs.exCharacters
      .slice(0, 12)
      .map((id) => KAMUI_EX_CHARACTERS.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [product]);

  if (!product || typeof document === 'undefined') return null;

  const livePrice = product.price + (activePlatform?.priceDelta ?? 0);
  const canBuy = (activePlatform?.stock ?? product.stockCount) > 0 && product.availability !== 'out_of_stock';
  const productThumb = getKamuiProductThumb(product.image, isDark);

  const handleQuickAdd = () => {
    if (!canBuy) return;
    flyProductToCart(imgRef.current, productThumb, intensity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return createPortal(
    <div
      className="kamui-quickpeek-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`نظرة سريعة: ${product.name}`}
      onClick={onClose}
    >
      <div className="kamui-quickpeek" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="kamui-quickpeek__close"
          aria-label="إغلاق المعاينة السريعة"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="kamui-quickpeek__top">
          <div className="kamui-quickpeek__media">
            <img ref={imgRef} src={productThumb} alt={product.name} />
          </div>

          <div className="kamui-quickpeek__info">
            <span className="kamui-stage__kicker">معاينة سريعة</span>
            <h3 className="kamui-quickpeek__title">{product.name}</h3>
            <p className="kamui-quickpeek__sub">{product.subtitle}</p>

            <div className="kamui-quickpeek__price">
              <AnimatedNumber value={livePrice} /> <small>ر.س</small>
              {product.regularPrice && product.regularPrice > livePrice && (
                <span className="kamui-dev-card__old-price">
                  {product.regularPrice.toLocaleString('ar-SA')} ر.س
                </span>
              )}
            </div>

            <div className="kamui-quickpeek__stats">
              <span>
                <img src={KAMUI_ICONS.diamond} alt="" width={14} height={14} />{' '}
                {product.specs.diamonds.toLocaleString('ar-SA')}
              </span>
              <span>
                <img src={KAMUI_ICONS.fragment} alt="" width={14} height={14} />{' '}
                {product.specs.fragments.toLocaleString('ar-SA')}
              </span>
              {product.specs.exCount > 0 && (
                <span>
                  <bdi dir="ltr">EX {product.specs.exCount}</bdi>
                </span>
              )}
              <span>
                <bdi dir="ltr">Rank {product.specs.rank}</bdi>
              </span>
              <span>
                <bdi dir="ltr">Support {product.specs.supportPercent}%</bdi>
              </span>
            </div>
          </div>
        </div>

        {/* Platform Quick Selector */}
        <div className="kamui-quickpeek__platforms">
          {product.variants.platforms.map((plat) => {
            const disabled = plat.stock <= 0;
            const active = plat.os === selectedOs;
            return (
              <button
                key={plat.os}
                type="button"
                disabled={disabled}
                className={`kamui-variant-btn${active ? ' is-selected' : ''}${disabled ? ' is-unavailable' : ''}`}
                onClick={() => !disabled && setSelectedOs(plat.os)}
              >
                <span className="kamui-variant-btn__title">{plat.label}</span>
                <span className="kamui-variant-btn__meta">
                  {disabled ? (
                    'غير متوفر'
                  ) : (
                    <>
                      متاح ({plat.stock})
                      {plat.priceDelta !== 0 && (
                        <>
                          {' · '}
                          <bdi dir="ltr">
                            {plat.priceDelta > 0 ? `+${plat.priceDelta}` : plat.priceDelta}
                          </bdi>{' '}
                          ر.س
                        </>
                      )}
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* EX Roster Preview */}
        {roster.length > 0 && (
          <div className="kamui-quickpeek__roster">
            <span className="kamui-quickpeek__roster-label">
              شخصيات EX بالحساب ({product.specs.exCount})
            </span>
            <div className="kamui-quickpeek__roster-row">
              {roster.map((ch) => (
                <img
                  key={ch.id}
                  src={ch.miniImage}
                  alt={ch.nameAr}
                  title={ch.nameAr}
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
                />
              ))}
              {product.specs.exCount > roster.length && (
                <span className="kamui-quickpeek__roster-more">
                  +{product.specs.exCount - roster.length}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="kamui-quickpeek__actions">
          <button
            type="button"
            disabled={!canBuy}
            className={`kamui-pdp__buy-btn${added ? ' is-added' : ''}`}
            onClick={handleQuickAdd}
          >
            {!canBuy ? 'نفذت الكمية' : added ? 'تمت الإضافة للسلة ✓' : 'إضافة فورية للسلة'}
          </button>
          <Link to={product.url} className="kamui-quickpeek__detail-link" onClick={onClose}>
            عرض التفاصيل الكاملة
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
