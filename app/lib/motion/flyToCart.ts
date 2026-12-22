import { allowsMotion, MOTION_EASING, type MotionIntensity } from './tokens';

const CARD = '.s-product-card-entry[data-product-id]';
/** On phones the bottom menu's cart comes first: the notice lies over the header there. */
const CART_BUTTONS = ['.mobile-bottom-bar__item--cart', '.site-header salla-cart-summary'];
/** Points on the curve: enough for a smooth path between them. */
const STEPS = 24;

let pressedCard: HTMLElement | null = null;

/**
 * Click listener (capture phase) that remembers the card a shopper pressed: the same product can
 * be on the page in several lists, and its picture should leave from the pressed one.
 */
export function rememberPressedCard(event: Event): void {
  pressedCard = (event.target as Element | null)?.closest?.<HTMLElement>(CARD) ?? null;
}

/**
 * Sends a small copy of the product's picture from its card, or from the product page's gallery,
 * to the cart button, which then bounces. Call it once Salla has confirmed the item: it is
 * decoration, and must not promise something that failed. Follows the page's motion level
 * (`<html data-motion>`, "off" when the shopper asked for reduced motion); "minimal" only bounces.
 */
export function flyToCart(productId: string): void {
  const level = document.documentElement.dataset.motion as MotionIntensity | undefined;
  if (!level || !allowsMotion(level, 'minimal')) return;

  const cart = CART_BUTTONS.map((button) => document.querySelector<HTMLElement>(button)).find(
    (button): button is HTMLElement => !!button && isOnScreen(button)
  );
  if (!cart) return;

  const picture = allowsMotion(level, 'balanced') ? findPicture(productId) : undefined;
  if (!picture) {
    bounce(cart);
    return;
  }

  const from = picture.getBoundingClientRect();
  const to = cart.getBoundingClientRect();
  const size = Math.min(84, Math.max(52, from.width * 0.32));
  const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
  // The curve is pulled up above both ends, more so on a long way, but not off the screen.
  const lift = Math.min(160, Math.max(70, Math.abs(end.x - start.x) * 0.24));
  const top = {
    x: (start.x + end.x) / 2,
    y: Math.max(size / 2, Math.min(start.y, end.y) - lift),
  };
  const turn = end.x > start.x ? 14 : -14;

  const copy = document.createElement('img');
  copy.src = picture.currentSrc || picture.src;
  copy.alt = '';
  copy.className = 'cart-flight';
  copy.style.width = copy.style.height = `${size}px`;
  document.body.append(copy);

  const frames = Array.from({ length: STEPS + 1 }, (_, step) => {
    const time = step / STEPS;
    const t = 1 - (1 - time) ** 3; // fast start, soft landing
    const x = (1 - t) ** 2 * start.x + 2 * (1 - t) * t * top.x + t ** 2 * end.x;
    const y = (1 - t) ** 2 * start.y + 2 * (1 - t) * t * top.y + t ** 2 * end.y;
    return {
      transform: `translate(${x - size / 2}px, ${y - size / 2}px) scale(${1 - t * 0.72}) rotate(${Math.sin(t * Math.PI) * turn}deg)`,
      opacity: time > 0.8 ? (1 - time) / 0.2 : 1,
    };
  });
  copy.animate(frames, level === 'immersive' ? 720 : 600).onfinish = () => {
    copy.remove();
    bounce(cart);
  };
}

function findPicture(productId: string): HTMLImageElement | undefined {
  const cards = [pressedCard, ...document.querySelectorAll<HTMLElement>(CARD)].filter(
    (card) => card?.dataset.productId === productId
  );
  // The product page's own row is `#product-<id>`; its slider shows one picture at a time.
  const gallery = `#product-${productId} .product-gallery`;
  return [
    ...cards.map((card) => card!.querySelector<HTMLImageElement>('.s-product-card-image img')),
    document.querySelector<HTMLImageElement>(`${gallery} .swiper-slide-active img`),
    document.querySelector<HTMLImageElement>(`${gallery} img`),
  ].find((image): image is HTMLImageElement => !!image && isOnScreen(image));
}

function isOnScreen(element: Element): boolean {
  const { width, height, top, bottom, left, right } = element.getBoundingClientRect();
  return (
    width > 0 &&
    height > 0 &&
    bottom > 0 &&
    right > 0 &&
    top < window.innerHeight &&
    left < window.innerWidth
  );
}

function bounce(cart: HTMLElement): void {
  cart.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.26)', offset: 0.35 },
      { transform: 'scale(0.92)', offset: 0.7 },
      { transform: 'scale(1)' },
    ].map((frame) => ({ ...frame, easing: MOTION_EASING.spring })),
    480
  );
}
