import { memo } from 'react';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

interface BannerItem {
  image?: string;
  url?: string;
  title?: string;
  description?: string;
}

export interface EnhancedSquareBannersProps {
  data: {
    banners: BannerItem[];
    position?: number;
    [key: string]: unknown;
  };
}

function BannerTile({ banner }: { banner: BannerItem }) {
  const { t } = useTranslation();
  const { image, url, title, description } = banner;
  const hasText = Boolean(title || description);
  const content = (
    <>
      <Image
        src={image}
        // The text over the picture names the tile, or the call to action when it has none.
        alt={hasText ? '' : t('blocks.home.discover_now', 'Discover now')}
        className="kamui-tile__img"
        width={800}
        height={600}
      />
      {hasText && (
        <div className="kamui-tile__text">
          {title && <h3 className="kamui-tile__title">{title}</h3>}
          {description && <p className="kamui-tile__desc">{description}</p>}
        </div>
      )}
    </>
  );
  const className = `kamui-tile${hasText ? ' has-text' : ''}`;

  // A tile without a link isn't one: `#` would only jump to the top.
  return url ? (
    <Link to={url} className={className}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/**
 * `enhanced-square-banners` home block: picture tiles with their text on a dark edge. The grid
 * follows the number of tiles, with no gap in its last row (`06-kamui/blocks.scss`); five make a
 * mosaic with a tall one in the middle.
 */
export const EnhancedSquareBanners = memo(function EnhancedSquareBanners({
  data,
}: EnhancedSquareBannersProps) {
  const { banners } = data;
  if (!banners?.length) return null;

  return (
    <div className="kamui-tiles">
      {banners.map((banner, index) => (
        // A static settings list whose items have no id: see
        // .react-doctor/false-positives.md.
        // react-doctor-disable-next-line react-doctor/no-array-index-as-key
        <BannerTile key={index} banner={banner} />
      ))}
    </div>
  );
});
