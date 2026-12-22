import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flyToCart, rememberPressedCard } from '../../../app/lib/motion/flyToCart';

const moved: { element: Element; animation: { onfinish?: () => void } }[] = [];
const copies = () => document.querySelectorAll<HTMLImageElement>('.cart-flight');

/** Gives an element a place on screen; jsdom has no layout of its own. */
function place(selector: string, left: number, top: number) {
  document.querySelector(selector)!.getBoundingClientRect = () => new DOMRect(left, top, 100, 50);
}

const card = (name: string) =>
  `<div class="s-product-card-entry ${name}" data-product-id="7"><button>Add</button>
    <div class="s-product-card-image"><img src="https://cdn.test/${name}.jpg"></div></div>`;

describe('flyToCart', () => {
  beforeEach(() => {
    moved.length = 0;
    Element.prototype.animate = vi.fn(function (this: Element) {
      const animation = {};
      moved.push({ element: this, animation });
      return animation as Animation;
    });
    document.documentElement.dataset.motion = 'balanced';
    document.body.innerHTML = `<header class="site-header"><salla-cart-summary></salla-cart-summary></header>
      ${card('first')}${card('second')}<a class="mobile-bottom-bar__item--cart"></a>`;
    place('salla-cart-summary', 0, 0);
    place('.first img', 400, 300);
    place('.second img', 600, 300);
  });

  afterEach(() => {
    delete document.documentElement.dataset.motion;
    document.body.innerHTML = '';
    delete (Element.prototype as { animate?: unknown }).animate;
  });

  it("flies the pressed card's picture to the cart, which bounces when it lands", () => {
    document.addEventListener('click', rememberPressedCard, { capture: true, once: true });
    document.querySelector<HTMLElement>('.second button')!.click();
    flyToCart('7');
    expect([...copies()].map((copy) => copy.src)).toEqual(['https://cdn.test/second.jpg']);

    moved[0].animation.onfinish!();
    expect(copies()).toHaveLength(0);
    expect(moved[1].element.tagName).toBe('SALLA-CART-SUMMARY');
  });

  it("goes to the bottom menu's cart when a phone shows it", () => {
    place('.mobile-bottom-bar__item--cart', 150, 700);
    flyToCart('7');
    moved[0].animation.onfinish!();
    expect(moved[1].element.className).toBe('mobile-bottom-bar__item--cart');
  });

  it("starts from the picture shown in the product page's gallery", () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="product-9"><div class="product-gallery"><img src="https://cdn.test/other.jpg">
        <div class="swiper-slide-active"><img src="https://cdn.test/shown.jpg"></div></div></div>`
    );
    place('.swiper-slide-active img', 300, 100);
    flyToCart('9');
    expect(copies()[0].src).toBe('https://cdn.test/shown.jpg');
  });

  it('only bounces the cart with minimal motion, and does nothing with motion off', () => {
    document.documentElement.dataset.motion = 'minimal';
    flyToCart('7');
    document.documentElement.dataset.motion = 'off';
    flyToCart('7');
    expect(copies()).toHaveLength(0);
    expect(moved.map(({ element }) => element.tagName)).toEqual(['SALLA-CART-SUMMARY']);
  });
});
