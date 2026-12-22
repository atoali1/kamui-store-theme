import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { SallaCountDown } from '@salla.sa/twilight-components-react/count-down';
import { blockLimit } from '../../lib/blockLimit';
import { ksaDateText, offerEnd } from '../../lib/offerEnd';
import { readBool, readIds, readText } from '../../lib/theme/settingsValue';
import { ProductSkeletons } from '../common/ProductSkeletons';
import { ScrollCarousel } from '../common/ScrollCarousel';
import { ProductCard } from '../product';

export interface FlashDiscountProps {
  data: {
    title?: unknown;
    /** Products the merchant picked; every current offer of the store when empty. */
    products?: unknown;
    limit?: number | string;
    show_view_all?: unknown;
    position?: number;
    [key: string]: unknown;
  };
}

/** The most the API returns in one page: enough to find the offers that end first. */
const OFFERS_PAGE = 32;
const DEFAULT_LIMIT = 10;
const MINUTE = 60_000;

/**
 * `flash-discount` home block: offers that end soon, the soonest first, with a countdown to the
 * first end. The dates are the ones saved with each product's discount in Salla. When no offer
 * has one the block shows the current offers without a countdown, and with no offers it hides.
 */
export function FlashDiscount({ data }: FlashDiscountProps) {
  const { t, locale } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  const ids = readIds(data.products);
  const { data: result, isPending } = useQuery(
    product.queries.list(
      ids.length
        ? { source: 'selected', sourceValue: ids, perPage: ids.length }
        : { source: 'offers', perPage: OFFERS_PAGE }
    )
  );

  const offers = (result?.items ?? [])
    .filter((item: Product) => !item.is_out_of_stock)
    .map((item: Product) => ({ item, end: offerEnd(item.discount_ends) }));
  const ending = offers
    .filter((offer): offer is { item: Product; end: number } => !!offer.end && offer.end > now)
    .sort((a, b) => a.end - b.end);
  const nextEnd = ending[0]?.end;
  const shown = (nextEnd ? ending : offers.filter((offer) => !offer.end)).slice(
    0,
    blockLimit(data.limit) ?? DEFAULT_LIMIT
  );

  // Moves on to the next offer when the first one ends. In short steps: a timer can't wait weeks.
  useEffect(() => {
    if (!nextEnd) return;
    const wait = Math.min(MINUTE, Math.max(0, nextEnd - now) + 500);
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [nextEnd, now]);

  if (!isPending && !shown.length) return null;

  const title =
    readText(data.title, '', locale) ||
    (nextEnd
      ? t('kamui.blocks.flash_title', 'Offers ending soon')
      : t('kamui.rail.offers', 'Offers'));

  return (
    <div className="kamui-flash container">
      <ScrollCarousel
        title={title}
        displayAllUrl={readBool(data.show_view_all, true) ? '/offers' : null}
        intro={
          nextEnd && (
            <div className="kamui-flash__bar">
              <i className="sicon-time" aria-hidden="true" />
              <span>{t('kamui.blocks.flash_ends', 'The first offer ends in')}</span>
              {/* A new element per end date: the web component reads its date only once. */}
              <SallaCountDown key={nextEnd} date={ksaDateText(nextEnd)} labeled digits="en" />
            </div>
          )
        }
      >
        {isPending ? (
          <ProductSkeletons />
        ) : (
          shown.map(({ item }) => (
            <div key={item.id} className="s-products-carousel__slide">
              <ProductCard product={item} layout="vertical" />
            </div>
          ))
        )}
      </ScrollCarousel>
    </div>
  );
}
