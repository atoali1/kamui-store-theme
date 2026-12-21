import { KamuiDefaultHomepage } from './kamui';

export interface LatestProductsProps {
  data: {
    title?: string;
    priority?: boolean;
    [key: string]: unknown;
  };
}

/**
 * `latest-products` home block — rendered by the engine when the merchant has
 * not yet configured custom homepage blocks in the Salla dashboard.
 * Displays the complete Kamui Store storefront homepage in the exact requested
 * section order (1–9) with live Salla product carousels.
 */
export function LatestProducts(_props: LatestProductsProps) {
  return <KamuiDefaultHomepage />;
}
