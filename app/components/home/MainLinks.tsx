import { memo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { ScrollCarousel } from '../common/ScrollCarousel';

interface LinkItem {
  url?: string;
  icon?: string;
  image?: string;
  title?: string;
  link_title?: string;
  link_subtitle?: string;
}

interface Category {
  url?: string;
  icon?: string;
  image?: string;
  name?: string;
}

export interface MainLinksProps {
  data: {
    links?: LinkItem[];
    categories?: Category[];
    show_cats?: boolean;
    show_controls?: boolean;
    auto_play?: boolean;
    is_slider?: boolean;
    rounded_links?: boolean;
    centered_force?: boolean;
    custom_classes?: string;
    vertical_links?: boolean;
    grayscale_links?: boolean;
    simplified_links?: boolean;
    title?: string;
    description?: string;
    position?: number;
    [key: string]: unknown;
  };
}

/** `main-links` (round pictures or icons) and `square-links` (cards) home blocks: one row of links. */
export const MainLinks = memo(function MainLinks({ data }: MainLinksProps) {
  const {
    links = [],
    categories = [],
    show_cats: showCats = false,
    show_controls: showControls = false,
    title,
  } = data;

  const items = showCats ? categories : links;
  if (!items.length) return null;

  return (
    <div className="container">
      <ScrollCarousel title={title} showArrows={showControls}>
        {items.map((item, index) => {
          const itemTitle = showCats
            ? (item as Category).name
            : (item as LinkItem).title || (item as LinkItem).link_title;
          const itemIcon = showCats ? (item as Category).icon : (item as LinkItem).icon;
          const itemImage = showCats ? (item as Category).image : (item as LinkItem).image;
          const itemUrl = item.url || '#';

          if (!itemTitle && !showCats) return null;

          return (
            <Link
              // A static settings list with no id, and two entries may open the same page: see
              // .react-doctor/false-positives.md.
              // react-doctor-disable-next-line react-doctor/no-array-index-as-key
              key={index}
              to={itemUrl}
              className="slide--cat-entry"
            >
              {/* The item's image when it has one, filling the circle; its icon
                  otherwise. */}
              <span className="slide--cat-entry__media">
                {itemImage ? (
                  <img
                    // The CDN's 128px copy (sharp at 64px on 2x screens), not the original upload.
                    src={getCdnImageUrl(itemImage, { width: 128 }) ?? itemImage}
                    width="64"
                    height="64"
                    // The title right after it names the link; an alt would say it twice.
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ) : itemIcon ? (
                  <i className={itemIcon} />
                ) : null}
              </span>
              <span className="slide--cat-entry__title">{itemTitle}</span>
            </Link>
          );
        })}
      </ScrollCarousel>
    </div>
  );
});
