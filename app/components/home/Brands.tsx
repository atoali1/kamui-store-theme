import { memo } from 'react';
import type { Brand } from '@salla.sa/twilight-theme-engine/types';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { ScrollCarousel } from '../common/ScrollCarousel';

export interface BrandsData {
  brands: Brand[];
  title?: string;
  show_all?: boolean;
  position?: number;
  [key: string]: unknown;
}

export interface BrandsProps {
  data: BrandsData;
}

/** `brands` home block: the logos in one row, on tiles that stay light in dark mode so dark logos stay visible. */
export const Brands = memo(function Brands({ data }: BrandsProps) {
  const { brands, title } = data;
  // Twig's brands block shows "View All" by the theme's setting; the component sends no `show_all`.
  const { theme } = useTwilight();
  const showMoreButton = theme?.settings?.is_more_button_enabled;

  if (!brands.length) return null;

  return (
    <div className="container">
      <ScrollCarousel title={title} displayAllUrl={showMoreButton ? '/brands' : null}>
        {brands.map((brand) => (
          <Link key={brand.id} to={brand.url} className="brand-item">
            <img
              width="400"
              height="300"
              // The CDN's 400px (and 800px for sharp screens) copy, not the original upload.
              src={getCdnImageUrl(brand.logo, { width: 400 }) ?? brand.logo}
              srcSet={
                brand.logo
                  ? `${getCdnImageUrl(brand.logo, { width: 400 })} 1x, ${getCdnImageUrl(brand.logo, { width: 800 })} 2x`
                  : undefined
              }
              alt={brand.name}
              loading="lazy"
              decoding="async"
            />
          </Link>
        ))}
      </ScrollCarousel>
    </div>
  );
});
