import type { CSSProperties } from 'react';

export interface KamuiThemedImageProps {
  /** Desktop image for the active colour scheme (already resolved). */
  desktop: string;
  /** Mobile image for the active colour scheme; omitted or equal → one `<img>`. */
  mobile?: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
  width?: number;
  height?: number;
  draggable?: boolean;
  /** Extra attributes for the `<img>` (e.g. `data-position`). */
  imgProps?: Record<string, string | undefined>;
}

/** Viewport width under which the mobile artwork is used (matches the theme's phone layout). */
export const KAMUI_MOBILE_MEDIA = '(max-width: 767.98px)';

/**
 * An image with an optional phone-specific source. The browser downloads only
 * the source that matches the viewport, so desktop and mobile artwork never
 * load together.
 */
export function KamuiThemedImage({
  desktop,
  mobile,
  alt,
  className,
  style,
  priority = false,
  width,
  height,
  draggable,
  imgProps,
}: KamuiThemedImageProps) {
  const img = (
    <img
      src={desktop}
      alt={alt}
      className={className}
      style={style}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      draggable={draggable}
      {...imgProps}
    />
  );

  if (!mobile || mobile === desktop) return img;

  return (
    <picture style={{ display: 'contents' }}>
      <source media={KAMUI_MOBILE_MEDIA} srcSet={mobile} />
      {img}
    </picture>
  );
}
