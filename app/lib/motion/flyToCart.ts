import { allowsMotion, type MotionIntensity } from './tokens';

/**
 * Animates a lightweight GPU-composited clone of the selected product image
 * along a parabolic curve directly into the visible shopping cart trigger
 * (header cart on desktop or mobile bottom bar cart on phones), then triggers
 * a tactile spring pulse on the cart badge. Never blocks cart mutations.
 */
export function flyProductToCart(
  sourceEl: HTMLElement | null,
  imageUrl: string,
  intensity: MotionIntensity
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!allowsMotion(intensity, 'minimal')) return;

  // Locate visible cart target (desktop header cart or mobile bottom bar cart)
  const candidates = [
    document.querySelector<HTMLElement>('.site-header__actions salla-cart-summary'),
    document.querySelector<HTMLElement>('.site-header__actions .s-cart-summary-wrapper'),
    document.querySelector<HTMLElement>('.mobile-bottom-bar a[href*="cart"], .mobile-bottom-bar button[aria-label*="cart"]'),
  ];
  const target = candidates.find((el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
  });

  if (!target) return;

  const targetRect = target.getBoundingClientRect();
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;

  // In minimal mode, only trigger a crisp cart badge pulse without flight travel
  if (!allowsMotion(intensity, 'balanced') || !sourceEl) {
    pulseCartTarget(target);
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const startSize = Math.min(84, Math.max(52, srcRect.width * 0.32));
  const startX = srcRect.left + srcRect.width / 2;
  const startY = srcRect.top + srcRect.height / 2;

  const flyer = document.createElement('div');
  flyer.className = 'kamui-cart-flyer';
  flyer.setAttribute('aria-hidden', 'true');
  flyer.style.width = `${startSize}px`;
  flyer.style.height = `${startSize}px`;
  flyer.style.left = '0px';
  flyer.style.top = '0px';
  flyer.style.transform = `translate3d(${startX - startSize / 2}px, ${startY - startSize / 2}px, 0) scale(1)`;

  const img = document.createElement('img');
  img.src = imageUrl;
  img.alt = '';
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  // Parabolic control point lifted gently above the midpoint
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - Math.min(160, Math.max(70, Math.abs(endX - startX) * 0.24));
  const duration = intensity === 'immersive' ? 720 : 600;
  const startTime = performance.now();

  const step = (now: number) => {
    const rawT = Math.min(1, (now - startTime) / duration);
    // Ease out cubic for snappy launch & soft landing
    const t = 1 - Math.pow(1 - rawT, 3);
    const inv = 1 - t;
    const x = inv * inv * startX + 2 * inv * t * midX + t * t * endX;
    const y = inv * inv * startY + 2 * inv * t * midY + t * t * endY;
    const scale = 1 - t * 0.72;
    const opacity = rawT > 0.8 ? 1 - (rawT - 0.8) / 0.2 : 1;
    const rot = (endX > startX ? 1 : -1) * Math.sin(t * Math.PI) * 14;

    flyer.style.transform = `translate3d(${x - startSize / 2}px, ${y - startSize / 2}px, 0) scale(${scale}) rotate(${rot}deg)`;
    flyer.style.opacity = String(opacity);

    if (rawT < 1) {
      requestAnimationFrame(step);
    } else {
      flyer.remove();
      pulseCartTarget(target);
    }
  };

  requestAnimationFrame(step);
}

function pulseCartTarget(target: HTMLElement) {
  target.classList.remove('is-cart-bouncing');
  void target.offsetWidth;
  target.classList.add('is-cart-bouncing');
  window.setTimeout(() => target.classList.remove('is-cart-bouncing'), 520);
}
