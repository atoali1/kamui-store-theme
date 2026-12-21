import type { KamuiBrand } from './kamuiHeaderSettings';

/**
 * The Kamui logo + wordmark used by the header and the nav drawer. Its content
 * comes from the Theme Editor (`kamui_logo_*`, `kamui_brand_*`); unset, it is
 * the original Kamui artwork with "KAMUI STORE / كاموي ستور".
 *
 * A dark-mode logo is rendered as a second image and swapped in CSS on
 * `html[data-kamui-theme='dark']`, so SSR and hydration agree.
 */
export function KamuiBrandMark({
  brand,
  size,
  textHidden = false,
}: {
  brand: KamuiBrand;
  size: number;
  /** Hide the wordmark from assistive tech (the link carries an sr-only name). */
  textHidden?: boolean;
}) {
  const lightClass = [
    'kamui-brand__logo',
    brand.logoFit ? 'kamui-brand__logo--fit' : '',
    brand.logoDark ? 'kamui-brand__logo--light' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const hasText = brand.textVisible && !!(brand.name || brand.accent || brand.subtitle);

  return (
    <>
      <img src={brand.logo} alt="" width={size} height={size} className={lightClass} />
      {brand.logoDark && (
        <img
          src={brand.logoDark}
          alt=""
          width={size}
          height={size}
          className="kamui-brand__logo kamui-brand__logo--fit kamui-brand__logo--dark"
        />
      )}
      {hasText && (
        <span className="kamui-brand__text" aria-hidden={textHidden || undefined}>
          {(brand.name || brand.accent) && (
            <span className="kamui-brand__name">
              {brand.name}
              {brand.name && brand.accent ? ' ' : ''}
              {brand.accent && <span className="kamui-brand__accent">{brand.accent}</span>}
            </span>
          )}
          {brand.subtitle && <span className="kamui-brand__sub">{brand.subtitle}</span>}
        </span>
      )}
    </>
  );
}
