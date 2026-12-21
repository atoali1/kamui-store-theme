export interface KamuiExCharacter {
  id: string;
  image: string;
  miniImage: string;
  nameAr: string;
  nameEn: string;
  query: string;
  accent?: 'crimson' | 'silver' | 'charcoal';
}

export const KAMUI_BANNERS = {
  hero: '/assets/kamui/banners/hero-kamui.webp',
  androidGems: '/assets/kamui/banners/cat-android-gems.webp',
  iphoneGems: '/assets/kamui/banners/cat-iphone-gems.webp',
  ex1To10: '/assets/kamui/banners/cat-ex-1-10.webp',
  ex11To20: '/assets/kamui/banners/cat-ex-11-20.webp',
  ex21Plus: '/assets/kamui/banners/cat-ex-21-plus.webp',
  androidGemsEx: '/assets/kamui/banners/cat-android-gems-ex.webp',
  iphoneGemsEx: '/assets/kamui/banners/cat-iphone-gems-ex.webp',
} as const;

export const KAMUI_SECTION_BGS = {
  gems: '/assets/kamui/banners/bg-section-gems.webp',
  exGallery: '/assets/kamui/banners/bg-section-ex-gallery.webp',
  exTiers: '/assets/kamui/banners/bg-section-ex-tiers.webp',
  gemsEx: '/assets/kamui/banners/bg-section-gems-ex.webp',
} as const;

/**
 * Planned dark-mode panoramic & category poster artwork manifest (8 banners + 4 section stages = 12 assets).
 * Target output directory: `/assets/kamui/banners/dark/`.
 * Values stay `null` until dark Nano Banana artwork is generated (quota reset 14:57 UTC) so zero 404 requests fire.
 */
export const KAMUI_DARK_BANNERS: Record<keyof typeof KAMUI_BANNERS, string | null> = {
  hero: null, // target: /assets/kamui/banners/dark/hero-kamui-dark.webp
  androidGems: null, // target: /assets/kamui/banners/dark/cat-android-gems-dark.webp
  iphoneGems: null, // target: /assets/kamui/banners/dark/cat-iphone-gems-dark.webp
  ex1To10: null, // target: /assets/kamui/banners/dark/cat-ex-1-10-dark.webp
  ex11To20: null, // target: /assets/kamui/banners/dark/cat-ex-11-20-dark.webp
  ex21Plus: null, // target: /assets/kamui/banners/dark/cat-ex-21-plus-dark.webp
  androidGemsEx: null, // target: /assets/kamui/banners/dark/cat-android-gems-ex-dark.webp
  iphoneGemsEx: null, // target: /assets/kamui/banners/dark/cat-iphone-gems-ex-dark.webp
};

export const KAMUI_DARK_SECTION_BGS: Record<keyof typeof KAMUI_SECTION_BGS, string | null> = {
  gems: null, // target: /assets/kamui/banners/dark/bg-section-gems-dark.webp
  exGallery: null, // target: /assets/kamui/banners/dark/bg-section-ex-gallery-dark.webp
  exTiers: null, // target: /assets/kamui/banners/dark/bg-section-ex-tiers-dark.webp
  gemsEx: null, // target: /assets/kamui/banners/dark/bg-section-gems-ex-dark.webp
};

/**
 * Theme-aware single-download product thumbnail resolver.
 * Converts `/assets/kamui/products/prod-XX.webp` → `/assets/kamui/products/prod-XX-dark.webp`
 * ONLY when `isDark === true`, ensuring the browser never downloads both light and dark variants simultaneously.
 */
export function getKamuiProductThumb(lightUrl: string, isDark: boolean): string {
  if (!isDark || !lightUrl) return lightUrl;
  return lightUrl.replace(
    /(\/assets\/kamui\/products\/prod-\d{2})\.webp$/i,
    '$1-dark.webp'
  );
}

export const KAMUI_STORE_CONTACT = {
  nameAr: 'متجر كاموي',
  nameEn: 'Kamui Store',
  whatsappDisplay: '+966 56 056 9948',
  whatsappUrl: 'https://wa.me/966560569948',
  descriptionAr:
    'متجر كاموي متخصص في حسابات باونتي راش، بما يشمل حسابات الجواهر والاكستريم والحسابات المخصصة، مع خيارات متنوعة تناسب مختلف احتياجات اللاعبين. نسعى لتقديم تجربة شراء سهلة وأسعار منافسة ودعم مستمر لعملائنا.',
} as const;

export const KAMUI_ICONS = {
  logo: '/assets/kamui/icons/kamui-logo.webp',
  opbrLogo: '/assets/kamui/icons/opbr-logo.webp',
  diamond: '/assets/kamui/icons/rainbow-diamond.webp',
  fragment: '/assets/kamui/icons/fragment.webp',
} as const;

export const KAMUI_PRODUCT_PLACEHOLDER = '/assets/kamui/products/opbr-account-card.webp';

/**
 * All 38 supplied Extreme (EX) OPBR characters in `image-resources/all-extreme-characters/`,
 * ordered strictly NEWEST to OLDEST (38 → 01).
 * Full-quality `/assets/kamui/ex/XX.webp` is used for the 3× EX Gallery & large PDP cards;
 * crisp 96×96 `/assets/kamui/ex-mini/XX.webp` is used for character filters & compact thumbnails.
 */
export const KAMUI_EX_CHARACTERS: KamuiExCharacter[] = [
  { id: '38', image: '/assets/kamui/ex/38.webp', miniImage: '/assets/kamui/ex-mini/38.webp', nameAr: 'غونكو', nameEn: 'Gunko', query: 'غونكو', accent: 'crimson' },
  { id: '37', image: '/assets/kamui/ex/37.webp', miniImage: '/assets/kamui/ex-mini/37.webp', nameAr: 'جو بيتر (الغوروسي)', nameEn: 'Ju Peter', query: 'Ju Peter', accent: 'charcoal' },
  { id: '36', image: '/assets/kamui/ex/36.webp', miniImage: '/assets/kamui/ex-mini/36.webp', nameAr: 'واركوري (الغوروسي)', nameEn: 'Warcury', query: 'Warcury', accent: 'charcoal' },
  { id: '35', image: '/assets/kamui/ex/35.webp', miniImage: '/assets/kamui/ex-mini/35.webp', nameAr: 'بوني (نيكا)', nameEn: 'Bonney', query: 'Bonney', accent: 'silver' },
  { id: '34', image: '/assets/kamui/ex/34.webp', miniImage: '/assets/kamui/ex-mini/34.webp', nameAr: 'مارس (الغوروسي)', nameEn: 'Mars', query: 'Mars', accent: 'crimson' },
  { id: '33', image: '/assets/kamui/ex/33.webp', miniImage: '/assets/kamui/ex-mini/33.webp', nameAr: 'زورو و سانجي', nameEn: 'Zoro & Sanji', query: 'زورو', accent: 'crimson' },
  { id: '32', image: '/assets/kamui/ex/32.webp', miniImage: '/assets/kamui/ex-mini/32.webp', nameAr: 'إيثانبارون نصجورو', nameEn: 'Nusjuro', query: 'Nusjuro', accent: 'charcoal' },
  { id: '31', image: '/assets/kamui/ex/31.webp', miniImage: '/assets/kamui/ex-mini/31.webp', nameAr: 'اللحية السوداء V2', nameEn: 'Blackbeard V2', query: 'تيتش', accent: 'charcoal' },
  { id: '30', image: '/assets/kamui/ex/30.webp', miniImage: '/assets/kamui/ex-mini/30.webp', nameAr: 'ترافالغار لاو', nameEn: 'Law', query: 'لاو', accent: 'silver' },
  { id: '29', image: '/assets/kamui/ex/29.webp', miniImage: '/assets/kamui/ex-mini/29.webp', nameAr: 'ساتورن (الغوروسي)', nameEn: 'Saturn', query: 'ساتورن', accent: 'charcoal' },
  { id: '28', image: '/assets/kamui/ex/28.webp', miniImage: '/assets/kamui/ex-mini/28.webp', nameAr: 'جوي بوي / لوفي نيكا V2', nameEn: 'Joy Boy Luffy', query: 'جوي بوي', accent: 'silver' },
  { id: '27', image: '/assets/kamui/ex/27.webp', miniImage: '/assets/kamui/ex-mini/27.webp', nameAr: 'كيزارو (بورسالينو)', nameEn: 'Kizaru', query: 'كيزارو', accent: 'silver' },
  { id: '26', image: '/assets/kamui/ex/26.webp', miniImage: '/assets/kamui/ex-mini/26.webp', nameAr: 'سابو', nameEn: 'Sabo', query: 'سابو', accent: 'crimson' },
  { id: '25', image: '/assets/kamui/ex/25.webp', miniImage: '/assets/kamui/ex-mini/25.webp', nameAr: 'كوزان (أوكيجي)', nameEn: 'Kuzan', query: 'كوزان', accent: 'silver' },
  { id: '24', image: '/assets/kamui/ex/24.webp', miniImage: '/assets/kamui/ex-mini/24.webp', nameAr: 'مونكي دي غارب', nameEn: 'Garp', query: 'غارب', accent: 'crimson' },
  { id: '23', image: '/assets/kamui/ex/23.webp', miniImage: '/assets/kamui/ex-mini/23.webp', nameAr: 'شانكس (كاموساري)', nameEn: 'Kamusari Shanks', query: 'شانكس', accent: 'crimson' },
  { id: '22', image: '/assets/kamui/ex/22.webp', miniImage: '/assets/kamui/ex-mini/22.webp', nameAr: 'روب لوتشي', nameEn: 'Lucci', query: 'لوتشي', accent: 'charcoal' },
  { id: '21', image: '/assets/kamui/ex/21.webp', miniImage: '/assets/kamui/ex-mini/21.webp', nameAr: 'إس-سنيك', nameEn: 'S-Snake', query: 'S-Snake', accent: 'crimson' },
  { id: '20', image: '/assets/kamui/ex/20.webp', miniImage: '/assets/kamui/ex-mini/20.webp', nameAr: 'جول دي روجر (الأسود)', nameEn: 'Dark Roger', query: 'روجر', accent: 'charcoal' },
  { id: '19', image: '/assets/kamui/ex/19.webp', miniImage: '/assets/kamui/ex-mini/19.webp', nameAr: 'اللحية البيضاء', nameEn: 'Whitebeard', query: 'اللحية البيضاء', accent: 'silver' },
  { id: '18', image: '/assets/kamui/ex/18.webp', miniImage: '/assets/kamui/ex-mini/18.webp', nameAr: 'آيس و ياماتو', nameEn: 'Yace', query: 'آيس', accent: 'crimson' },
  { id: '17', image: '/assets/kamui/ex/17.webp', miniImage: '/assets/kamui/ex-mini/17.webp', nameAr: 'لوفي (جير 5)', nameEn: 'Gear 5 Luffy', query: 'لوفي', accent: 'silver' },
  { id: '16', image: '/assets/kamui/ex/16.webp', miniImage: '/assets/kamui/ex-mini/16.webp', nameAr: 'كيد و لاو', nameEn: 'Klaw', query: 'كيد', accent: 'charcoal' },
  { id: '15', image: '/assets/kamui/ex/15.webp', miniImage: '/assets/kamui/ex-mini/15.webp', nameAr: 'ياماتو (الهجين)', nameEn: 'Hybrid Yamato', query: 'ياماتو', accent: 'silver' },
  { id: '14', image: '/assets/kamui/ex/14.webp', miniImage: '/assets/kamui/ex-mini/14.webp', nameAr: 'زورو (أونيغاشيما)', nameEn: 'Oni Zoro', query: 'زورو', accent: 'silver' },
  { id: '13', image: '/assets/kamui/ex/13.webp', miniImage: '/assets/kamui/ex-mini/13.webp', nameAr: 'كايدو (الهجين)', nameEn: 'Hybrid Kaido', query: 'كايدو', accent: 'charcoal' },
  { id: '12', image: '/assets/kamui/ex/12.webp', miniImage: '/assets/kamui/ex-mini/12.webp', nameAr: 'بيغ مام (أونيغاشيما)', nameEn: 'Olin Big Mom', query: 'بيغ مام', accent: 'crimson' },
  { id: '11', image: '/assets/kamui/ex/11.webp', miniImage: '/assets/kamui/ex-mini/11.webp', nameAr: 'شانكس (فيلم ريد)', nameEn: 'FR Shanks', query: 'شانكس', accent: 'crimson' },
  { id: '10', image: '/assets/kamui/ex/10.webp', miniImage: '/assets/kamui/ex-mini/10.webp', nameAr: 'زيفير', nameEn: 'Zephyr', query: 'زيفير', accent: 'charcoal' },
  { id: '09', image: '/assets/kamui/ex/09.webp', miniImage: '/assets/kamui/ex-mini/09.webp', nameAr: 'لوفي (الأحلام)', nameEn: 'EX Luffy', query: 'لوفي', accent: 'crimson' },
  { id: '08', image: '/assets/kamui/ex/08.webp', miniImage: '/assets/kamui/ex-mini/08.webp', nameAr: 'كايدو (المدافع)', nameEn: 'Kaido Defender', query: 'كايدو', accent: 'charcoal' },
  { id: '07', image: '/assets/kamui/ex/07.webp', miniImage: '/assets/kamui/ex-mini/07.webp', nameAr: 'ياماتو', nameEn: 'Yamato', query: 'ياماتو', accent: 'silver' },
  { id: '06', image: '/assets/kamui/ex/06.webp', miniImage: '/assets/kamui/ex-mini/06.webp', nameAr: 'أكاينو (الأدميرال)', nameEn: 'Akainu', query: 'أكاينو', accent: 'crimson' },
  { id: '05', image: '/assets/kamui/ex/05.webp', miniImage: '/assets/kamui/ex-mini/05.webp', nameAr: 'جول دي روجر (الأخضر)', nameEn: 'Gol D. Roger', query: 'روجر', accent: 'crimson' },
  { id: '04', image: '/assets/kamui/ex/04.webp', miniImage: '/assets/kamui/ex-mini/04.webp', nameAr: 'كوزوكي أودين', nameEn: 'Oden', query: 'أودين', accent: 'crimson' },
  { id: '03', image: '/assets/kamui/ex/03.webp', miniImage: '/assets/kamui/ex-mini/03.webp', nameAr: 'بيغ مام (هونغري)', nameEn: 'Big Mom', query: 'بيغ مام', accent: 'silver' },
  { id: '02', image: '/assets/kamui/ex/02.webp', miniImage: '/assets/kamui/ex-mini/02.webp', nameAr: 'شانكس (مارينفورد)', nameEn: 'Shanks MF', query: 'شانكس', accent: 'crimson' },
  { id: '01', image: '/assets/kamui/ex/01.webp', miniImage: '/assets/kamui/ex-mini/01.webp', nameAr: 'تيتش (اللحية السوداء)', nameEn: 'Blackbeard', query: 'تيتش', accent: 'charcoal' },
];
