/**
 * Built-in Kamui artwork, links and contact details. Every home block falls back to
 * these when its Theme Editor field is empty.
 */

/** One artwork as a desktop file and its phone crop (< 768px). */
export interface KamuiArt {
  desktop: string;
  mobile: string;
}

const banner = (desktop: string, mobile: string): KamuiArt => ({
  desktop: `/assets/kamui/banners/${desktop}.webp`,
  mobile: `/assets/kamui/banners/${mobile}.webp`,
});

/** Main banner: 3:1 on desktop, 27:20 on phones. The copy is part of the picture. */
export const KAMUI_HERO_ART = banner('hero-desktop', 'hero-mobile');

/** Section backdrops: their top band carries the title, the cards sit over the rest. */
export const KAMUI_STAGE_ART = {
  gems: banner('stage-gems', 'stage-gems-mobile'),
  exGallery: banner('stage-ex-gallery', 'stage-ex-gallery-mobile'),
  exTiers: banner('stage-ex-tiers', 'stage-ex-tiers-mobile'),
  gemsEx: banner('stage-gems-ex', 'stage-gems-ex-mobile'),
} as const;

/** Category cards. Gems cards are 2:1 (4:5 on phones), EX tiers 4:5 (10:13 on phones). */
export const KAMUI_CARD_ART = {
  androidGems: banner('cat-android-gems-wide', 'cat-android-gems'),
  iphoneGems: banner('cat-iphone-gems-wide', 'cat-iphone-gems'),
  ex1To10: banner('cat-ex-1-10', 'cat-ex-1-10-tile'),
  ex11To20: banner('cat-ex-11-20', 'cat-ex-11-20-tile'),
  ex21Plus: banner('cat-ex-21-plus', 'cat-ex-21-plus-tile'),
  androidGemsEx: banner('cat-android-gems-ex-wide', 'cat-android-gems-ex'),
  iphoneGemsEx: banner('cat-iphone-gems-ex-wide', 'cat-iphone-gems-ex'),
} as const;

/**
 * Kamui Store's own pages, used as the built-in links of the artwork above. Each one
 * can be replaced from the Theme Editor.
 */
export const KAMUI_LINKS = {
  offers: '/offers',
  gemsAll: '/حسابات-جواهر/c987540127',
  gemsAndroid: '/حسابات-جواهر-للاندرويد/c869516291',
  gemsIphone: '/حسابات-جواهر-للايفون/c1185620079',
  exAll: '/جميع-حسابات-الاكستريم/c150951925',
  ex1To10: '/حسابات-1-10-اكستريم/c635022831',
  ex11To20: '/حسابات-11-20-اكسريم/c1099164649',
  ex21Plus: '/حسابات-21-اكستريم/c325585642',
  gemsExAndroid: '/جواهر-مع-اكستريم/c1852705301',
  gemsExIphone: '/جواهر-مع-اكستريم/c2099664497',
  rare: '/حسابات-لقطه-ما-تتكرر/c623926618',
  tickets: '/شحن-التيكتات-بارخص-الاسعار/c1292576576',
  custom: '/خدمة-حسب-الطلب/c1466227269',
  followers: '/حسابات-المتابعين/c94354244',
} as const;

export const KAMUI_STORE_CONTACT = {
  whatsappDisplay: '+966 56 056 9948',
  whatsappUrl: 'https://wa.me/966560569948',
} as const;

export const KAMUI_ICONS = {
  logo: '/assets/kamui/icons/kamui-logo.webp',
  opbrLogo: '/assets/kamui/icons/opbr-logo.webp',
  diamond: '/assets/kamui/icons/rainbow-diamond.webp',
  fragment: '/assets/kamui/icons/fragment.webp',
  hyperBoost: '/assets/kamui/icons/hyperboost.webp',
} as const;

export interface KamuiExCharacter {
  id: string;
  /** Word searched in the store when the card is opened. */
  query: string;
  accent: 'crimson' | 'silver' | 'charcoal';
}

/**
 * Full-size EX pictures (320px). They are too heavy for the theme package, so they load
 * from a pinned copy of the theme's repository; `kamuiExMini` ships with the theme and
 * replaces one that fails to load.
 */
const EX_FULL_BASE =
  'https://cdn.jsdelivr.net/gh/atoali1/kamui-store-theme@fba2b85/public/assets/kamui/ex';

export const kamuiExImage = (id: string) => `${EX_FULL_BASE}/${id}.webp`;
export const kamuiExMini = (id: string) => `/assets/kamui/ex-mini/${id}.webp`;

/** The 38 Extreme (EX) characters, newest to oldest. Names: `kamui.ex.<id>` in `locales/`. */
export const KAMUI_EX_CHARACTERS: KamuiExCharacter[] = [
  { id: '38', query: 'غونكو', accent: 'crimson' },
  { id: '37', query: 'Ju Peter', accent: 'charcoal' },
  { id: '36', query: 'Warcury', accent: 'charcoal' },
  { id: '35', query: 'Bonney', accent: 'silver' },
  { id: '34', query: 'Mars', accent: 'crimson' },
  { id: '33', query: 'زورو', accent: 'crimson' },
  { id: '32', query: 'Nusjuro', accent: 'charcoal' },
  { id: '31', query: 'تيتش', accent: 'charcoal' },
  { id: '30', query: 'لاو', accent: 'silver' },
  { id: '29', query: 'ساتورن', accent: 'charcoal' },
  { id: '28', query: 'جوي بوي', accent: 'silver' },
  { id: '27', query: 'كيزارو', accent: 'silver' },
  { id: '26', query: 'سابو', accent: 'crimson' },
  { id: '25', query: 'كوزان', accent: 'silver' },
  { id: '24', query: 'غارب', accent: 'crimson' },
  { id: '23', query: 'شانكس', accent: 'crimson' },
  { id: '22', query: 'لوتشي', accent: 'charcoal' },
  { id: '21', query: 'S-Snake', accent: 'crimson' },
  { id: '20', query: 'روجر', accent: 'charcoal' },
  { id: '19', query: 'اللحية البيضاء', accent: 'silver' },
  { id: '18', query: 'آيس', accent: 'crimson' },
  { id: '17', query: 'لوفي', accent: 'silver' },
  { id: '16', query: 'كيد', accent: 'charcoal' },
  { id: '15', query: 'ياماتو', accent: 'silver' },
  { id: '14', query: 'زورو', accent: 'silver' },
  { id: '13', query: 'كايدو', accent: 'charcoal' },
  { id: '12', query: 'بيغ مام', accent: 'crimson' },
  { id: '11', query: 'شانكس', accent: 'crimson' },
  { id: '10', query: 'زيفير', accent: 'charcoal' },
  { id: '09', query: 'لوفي', accent: 'crimson' },
  { id: '08', query: 'كايدو', accent: 'charcoal' },
  { id: '07', query: 'ياماتو', accent: 'silver' },
  { id: '06', query: 'أكاينو', accent: 'crimson' },
  { id: '05', query: 'روجر', accent: 'crimson' },
  { id: '04', query: 'أودين', accent: 'crimson' },
  { id: '03', query: 'بيغ مام', accent: 'silver' },
  { id: '02', query: 'شانكس', accent: 'crimson' },
  { id: '01', query: 'تيتش', accent: 'charcoal' },
];
