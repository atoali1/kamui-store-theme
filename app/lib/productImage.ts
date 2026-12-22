import type { Product } from '@salla.sa/twilight-theme-engine/types';

/** The Twig Raed theme's placeholder, shown for a product with no photo yet. */
export const PRODUCT_IMAGE_PLACEHOLDER =
  'https://cdn.assets.salla.network/themes/1247874246/1.379.0/images/placeholder.png';

/**
 * The product with a photo to show, picked as the Twig card does: its image, its
 * thumbnail, then the placeholder. `isPlaceholder` says the last one was used.
 */
export function withImageFallback<T extends Pick<Product, 'image'> & { thumbnail?: string | null }>(
  product: T
): { product: T; isPlaceholder: boolean } {
  if (product.image?.url) return { product, isPlaceholder: false };
  const url = product.thumbnail || PRODUCT_IMAGE_PLACEHOLDER;
  return {
    product: { ...product, image: { ...product.image, url } },
    isPlaceholder: !product.thumbnail,
  };
}

/** `square` also covers portrait pictures: anything too tall for the card's wide frame. */
export type ImageShape = 'wide' | 'square';

const shapeOf = (width: number, height: number): ImageShape | undefined =>
  width > 0 && height > 0 ? (width / height < 1.35 ? 'square' : 'wide') : undefined;

/** The shape of a loaded picture. */
export function imageShape(img: Pick<HTMLImageElement, 'naturalWidth' | 'naturalHeight'>) {
  return shapeOf(img.naturalWidth, img.naturalHeight);
}

/** The shape written in a Salla image URL (`…-500x230.6-….jpg`), when it has one. */
export function urlImageShape(url: string) {
  const size = /-(\d{2,4})(?:\.\d+)?x(\d{2,4})(?:\.\d+)?-/.exec(url);
  return size ? shapeOf(Number(size[1]), Number(size[2])) : undefined;
}
