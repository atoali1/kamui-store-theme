import { getActiveCurrency } from '@salla.sa/twilight-theme-engine/api/client';
import { CurrencySymbol } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';

/**
 * An amount with its digits grouped ("1,300"), which the engine's own formatter leaves out.
 * `currency` is the product's: the API converts the amounts but still labels them in the
 * store's own currency, so the shopper's active one is shown.
 */
export function PriceText({
  value,
  currency,
}: {
  value: number | string | null | undefined;
  currency: string | undefined;
}) {
  const { store } = useTwilight();
  const amount = Number(value);
  const locale = store?.settings?.arabic_numbers_enabled ? 'ar-EG' : 'en-US';
  return (
    <>
      {Number.isFinite(amount)
        ? amount.toLocaleString(locale, { maximumFractionDigits: 2 })
        : value}{' '}
      <CurrencySymbol currency={getActiveCurrency(currency ?? '')} />
    </>
  );
}
