import type { ReactNode } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

export interface BlockHeadProps {
  title?: string;
  /** Smaller text under the title. */
  description?: string;
  /** Page behind «عرض الكل»; no link without it. */
  displayAllUrl?: string | null;
  /** Controls after that link, such as a carousel's arrows. */
  children?: ReactNode;
}

/**
 * Heading of a generic home block, in the look of the Kamui rails (`06-kamui/rails.scss`), so the
 * Theme Editor's heading and button settings apply to it too.
 */
export function BlockHead({ title, description, displayAllUrl, children }: BlockHeadProps) {
  const { t } = useTranslation();

  return (
    <div className="kamui-rail__head kamui-block-head">
      <div className="kamui-rail__title-wrap">
        {title && <span className="kamui-rail__accent-bar" aria-hidden="true" />}
        <div className="kamui-block-head__text">
          {title && <h2 className="kamui-rail__title">{title}</h2>}
          {description && <p className="kamui-block-head__desc">{description}</p>}
        </div>
      </div>
      <div className="kamui-rail__controls">
        {displayAllUrl && (
          <Link to={displayAllUrl} className="kamui-rail__all-link">
            {t('blocks.home.display_all', 'View All')}
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}
