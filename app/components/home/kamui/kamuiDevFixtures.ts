import { KAMUI_BANNERS } from './kamuiAssets';

export type KamuiOS = 'android' | 'ios';
export type KamuiAvailability = 'in_stock' | 'low_stock' | 'out_of_stock';
export type KamuiRailKey = 'latest' | 'featured' | 'selected' | 'offers';

export interface KamuiPlatformVariant {
  os: KamuiOS;
  label: string;
  sku: string;
  priceDelta: number;
  stock: number; // 0 = unavailable / disabled
}

export interface KamuiCharacterOption {
  exId: string;
  nameAr: string;
  priceDelta: number;
  available: boolean;
}

export interface KamuiDeliveryOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface KamuiDevFixtureProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  price: number;
  regularPrice?: number;
  badge?: string;
  url: string;
  image: string;
  gallery: string[];
  category: 'gems' | 'ex' | 'gems-ex';
  featuredGroup: 'latest' | 'selected' | 'offers';
  availability: KamuiAvailability;
  stockCount: number;
  sku: string;
  /** Read-only OPBR Account Attributes (strictly separated from purchasable variants). */
  specs: {
    os: KamuiOS;
    diamonds: number;
    fragments: number;
    exCount: number;
    bfCount: number;
    exCharacters: string[]; // IDs from KAMUI_EX_CHARACTERS ('01'..'38')
    rank: number;
    supportPercent: number;
    hyperBoost: number;
    transferMethod: string;
  };
  /** Purchasable Salla-style variant options (dynamic price/stock/SKU). */
  variants: {
    platforms: KamuiPlatformVariant[];
    starterCharacters?: KamuiCharacterOption[];
    deliveryPlans: KamuiDeliveryOption[];
  };
}

const DEFAULT_DELIVERY_PLANS: KamuiDeliveryOption[] = [
  { id: 'standard-transfer', label: 'تسليم بيانات Transfer ID القياسي (مشمول)', priceDelta: 0 },
  { id: 'bind-assistance', label: 'مساعدة خطوة بخطوة في ربط وتأمين الحساب (+15 ر.س)', priceDelta: 15 },
];

const prodImg = (n: number) => `/assets/kamui/products/prod-${String(n).padStart(2, '0')}.webp`;

/**
 * 28 realistic local development-only OPBR products (`import.meta.env.DEV` ONLY),
 * covering 4 products across each of the 7 Kamui Store categories.
 * Used to validate filters, variants, product details, and availability states
 * without replacing real Salla integrations in production builds.
 */
export const KAMUI_DEV_PRODUCTS: KamuiDevFixtureProduct[] = [
  // =========================================================================
  // 1. ANDROID GEMS (01–04)
  // =========================================================================
  {
    id: 'kamui-dev-1',
    slug: 'android-3000-gems',
    name: 'حساب أندرويد | 3000 جوهرة',
    subtitle: 'حساب جواهر أندرويد جاهز للتفتيح على بانرات باونتي راش',
    price: 59,
    badge: 'أندرويد',
    url: '/kamui/pkamui-dev-1',
    image: prodImg(1),
    gallery: [prodImg(1), KAMUI_BANNERS.androidGems],
    category: 'gems',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 16,
    sku: 'KM-AND-3000G',
    specs: {
      os: 'android',
      diamonds: 3000,
      fragments: 300,
      exCount: 0,
      bfCount: 14,
      exCharacters: [],
      rank: 18,
      supportPercent: 110,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-3000G', priceDelta: 0, stock: 16 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-3000G', priceDelta: 8, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-2',
    slug: 'android-4500-gems-500-frags',
    name: 'حساب أندرويد | 4500 جوهرة + 500 حجر',
    subtitle: 'مخزون ممتاز من 4500 جوهرة مع 500 حجر تطوير 4 نجوم لأجهزة أندرويد',
    price: 75,
    regularPrice: 92,
    badge: 'خصم 18%',
    url: '/kamui/pkamui-dev-2',
    image: prodImg(2),
    gallery: [prodImg(2), KAMUI_BANNERS.androidGems],
    category: 'gems',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 12,
    sku: 'KM-AND-4500G',
    specs: {
      os: 'android',
      diamonds: 4500,
      fragments: 500,
      exCount: 0,
      bfCount: 18,
      exCharacters: [],
      rank: 22,
      supportPercent: 115,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-4500G', priceDelta: 0, stock: 12 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-4500G', priceDelta: 10, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-3',
    slug: 'android-5000-gems-1000-frags',
    name: 'حساب أندرويد | 5000 جوهرة + 1000 حجر',
    subtitle: 'الخيار الأشهر للأندرويد — 5000 جوهرة + 1000 حجر ذهبي جاهز للبانر القادم',
    price: 89,
    badge: 'الأكثر طلباً',
    url: '/kamui/pkamui-dev-3',
    image: prodImg(3),
    gallery: [prodImg(3), KAMUI_BANNERS.androidGems],
    category: 'gems',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 14,
    sku: 'KM-AND-5000G',
    specs: {
      os: 'android',
      diamonds: 5000,
      fragments: 1000,
      exCount: 0,
      bfCount: 22,
      exCharacters: [],
      rank: 25,
      supportPercent: 120,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-5000G', priceDelta: 0, stock: 14 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-5000G', priceDelta: 10, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-4',
    slug: 'android-6500-gems-1500-frags',
    name: 'حساب أندرويد | 6500 جوهرة + 1500 حجر',
    subtitle: 'أضخم مخزون جواهر للأندرويد مع 1500 حجر تطوير يكفي للماكس',
    price: 119,
    badge: 'مخزون ضخم',
    url: '/kamui/pkamui-dev-4',
    image: prodImg(4),
    gallery: [prodImg(4), KAMUI_BANNERS.androidGems],
    category: 'gems',
    featuredGroup: 'selected',
    availability: 'in_stock',
    stockCount: 6,
    sku: 'KM-AND-6500G',
    specs: {
      os: 'android',
      diamonds: 6500,
      fragments: 1500,
      exCount: 0,
      bfCount: 28,
      exCharacters: [],
      rank: 30,
      supportPercent: 126,
      hyperBoost: 2,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-6500G', priceDelta: 0, stock: 6 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-6500G', priceDelta: 15, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 2. IPHONE GEMS (05–08)
  // =========================================================================
  {
    id: 'kamui-dev-5',
    slug: 'iphone-3000-gems',
    name: 'حساب آيفون | 3000 جوهرة',
    subtitle: 'حساب جواهر مخصص لأجهزة آيفون iOS برصيد 3000 جوهرة',
    price: 65,
    badge: 'آيفون iOS',
    url: '/kamui/pkamui-dev-5',
    image: prodImg(5),
    gallery: [prodImg(5), KAMUI_BANNERS.iphoneGems],
    category: 'gems',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 11,
    sku: 'KM-IOS-3000G',
    specs: {
      os: 'ios',
      diamonds: 3000,
      fragments: 300,
      exCount: 0,
      bfCount: 14,
      exCharacters: [],
      rank: 18,
      supportPercent: 110,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-3000G', priceDelta: 0, stock: 11 },
        { os: 'android', label: 'Android', sku: 'KM-AND-3000G', priceDelta: -6, stock: 8 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-6',
    slug: 'iphone-4000-gems-500-frags',
    name: 'حساب آيفون | 4000 جوهرة + 500 حجر',
    subtitle: 'حساب آيفون iOS برصيد 4000 جوهرة + 500 حجر 4 نجوم بسعر عرض خاص',
    price: 79,
    regularPrice: 95,
    badge: 'خصم 17%',
    url: '/kamui/pkamui-dev-6',
    image: prodImg(6),
    gallery: [prodImg(6), KAMUI_BANNERS.iphoneGems],
    category: 'gems',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 10,
    sku: 'KM-IOS-4000G',
    specs: {
      os: 'ios',
      diamonds: 4000,
      fragments: 500,
      exCount: 0,
      bfCount: 17,
      exCharacters: [],
      rank: 21,
      supportPercent: 114,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-4000G', priceDelta: 0, stock: 10 },
        { os: 'android', label: 'Android', sku: 'KM-AND-4000G', priceDelta: -5, stock: 6 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-7',
    slug: 'iphone-5000-gems-1000-frags',
    name: 'حساب آيفون | 5000 جوهرة + 1000 حجر',
    subtitle: 'حساب جواهر آيفون iOS بـ 5000 جوهرة و1000 حجر تطوير',
    price: 95,
    badge: 'الأكثر طلباً',
    url: '/kamui/pkamui-dev-7',
    image: prodImg(7),
    gallery: [prodImg(7), KAMUI_BANNERS.iphoneGems],
    category: 'gems',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 9,
    sku: 'KM-IOS-5000G',
    specs: {
      os: 'ios',
      diamonds: 5000,
      fragments: 1000,
      exCount: 0,
      bfCount: 21,
      exCharacters: [],
      rank: 24,
      supportPercent: 118,
      hyperBoost: 0,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-5000G', priceDelta: 0, stock: 9 },
        { os: 'android', label: 'Android', sku: 'KM-AND-5000G', priceDelta: -6, stock: 7 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-8',
    slug: 'iphone-6000-gems-1500-frags',
    name: 'حساب آيفون | 6000 جوهرة + 1500 حجر',
    subtitle: 'حساب آيفون فاخر بـ 6000 جوهرة و1500 حجر لتفتيح أحدث الإكستريم',
    price: 125,
    badge: 'مميز iOS',
    url: '/kamui/pkamui-dev-8',
    image: prodImg(8),
    gallery: [prodImg(8), KAMUI_BANNERS.iphoneGems],
    category: 'gems',
    featuredGroup: 'selected',
    availability: 'low_stock',
    stockCount: 2,
    sku: 'KM-IOS-6000G',
    specs: {
      os: 'ios',
      diamonds: 6000,
      fragments: 1500,
      exCount: 0,
      bfCount: 26,
      exCharacters: [],
      rank: 29,
      supportPercent: 124,
      hyperBoost: 2,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-6000G', priceDelta: 0, stock: 2 },
        { os: 'android', label: 'Android', sku: 'KM-AND-6000G', priceDelta: -8, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 3. EX ACCOUNTS 1–10 (09–12)
  // =========================================================================
  {
    id: 'kamui-dev-9',
    slug: 'ex-gunko-plus-2-ex',
    name: 'حساب غونكو + 2 اكستريم',
    subtitle: 'تشكيلة تبدأ بأحدث إكستريم غونكو مع سابو وروب لوتشي وسبورت متوازن',
    price: 159,
    badge: 'جديد EX',
    url: '/kamui/pkamui-dev-9',
    image: prodImg(9),
    gallery: [prodImg(9), KAMUI_BANNERS.ex1To10, '/assets/kamui/ex/38.webp'],
    category: 'ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 4,
    sku: 'KM-EX3-GUNKO',
    specs: {
      os: 'android',
      diamonds: 650,
      fragments: 550,
      exCount: 3,
      bfCount: 46,
      exCharacters: ['38', '26', '22'],
      rank: 42,
      supportPercent: 144,
      hyperBoost: 8,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX3-GUNKO', priceDelta: 0, stock: 4 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX3-GUNKO', priceDelta: 0, stock: 2 },
      ],
      starterCharacters: [
        { exId: '38', nameAr: 'غونكو + سابو + لوتشي', priceDelta: 0, available: true },
        { exId: '37', nameAr: 'إضافة جو بيتر EX', priceDelta: 45, available: true },
        { exId: '36', nameAr: 'إضافة واركوري EX', priceDelta: 45, available: false },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-10',
    slug: 'ex-shanks-plus-5-ex',
    name: 'حساب شانكس + 5 اكستريم',
    subtitle: 'شانكس كاموساري مع غارب وكوزان وجير 5 وزورو وروجر في حساب دوري SS',
    price: 219,
    regularPrice: 279,
    badge: 'خصم 22%',
    url: '/kamui/pkamui-dev-10',
    image: prodImg(10),
    gallery: [prodImg(10), KAMUI_BANNERS.ex1To10, '/assets/kamui/ex/23.webp'],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 3,
    sku: 'KM-EX6-SHANKS',
    specs: {
      os: 'ios',
      diamonds: 850,
      fragments: 700,
      exCount: 6,
      bfCount: 64,
      exCharacters: ['23', '24', '25', '17', '14', '05'],
      rank: 58,
      supportPercent: 152,
      hyperBoost: 18,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX6-SHANKS', priceDelta: 0, stock: 3 },
        { os: 'android', label: 'Android', sku: 'KM-AND-EX6-SHANKS', priceDelta: 0, stock: 3 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-11',
    slug: 'ex-luffy-g5-plus-8-ex',
    name: 'حساب لوفي جير 5 + 8 اكستريم',
    subtitle: 'لوفي جير 5 + جوي بوي + 7 شخصيات إكستريم قوية وميداليات جاهزة للعب',
    price: 295,
    badge: 'مميز',
    url: '/kamui/pkamui-dev-11',
    image: prodImg(11),
    gallery: [prodImg(11), KAMUI_BANNERS.ex1To10, '/assets/kamui/ex/17.webp'],
    category: 'ex',
    featuredGroup: 'selected',
    availability: 'in_stock',
    stockCount: 3,
    sku: 'KM-EX9-G5LUFFY',
    specs: {
      os: 'android',
      diamonds: 1100,
      fragments: 950,
      exCount: 9,
      bfCount: 78,
      exCharacters: ['17', '28', '14', '15', '16', '22', '26', '18', '09'],
      rank: 68,
      supportPercent: 158,
      hyperBoost: 24,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX9-G5', priceDelta: 0, stock: 3 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX9-G5', priceDelta: 0, stock: 2 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-12',
    slug: 'ex-10-diverse',
    name: 'حساب 10 اكستريمات متنوعة',
    subtitle: '10 شخصيات إكستريم متكاملة بجميع الأدوار (مهاجم، مدافع، رانر) وسبورت 160%',
    price: 339,
    regularPrice: 410,
    badge: 'خصم 17%',
    url: '/kamui/pkamui-dev-12',
    image: prodImg(12),
    gallery: [prodImg(12), KAMUI_BANNERS.ex1To10],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 2,
    sku: 'KM-EX10-DIV',
    specs: {
      os: 'android',
      diamonds: 1250,
      fragments: 1100,
      exCount: 10,
      bfCount: 84,
      exCharacters: ['38', '31', '28', '27', '25', '24', '23', '20', '19', '17'],
      rank: 72,
      supportPercent: 160,
      hyperBoost: 28,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX10-DIV', priceDelta: 0, stock: 2 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX10-DIV', priceDelta: 0, stock: 1 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 4. EX ACCOUNTS 11–20 (13–16)
  // =========================================================================
  {
    id: 'kamui-dev-13',
    slug: 'ex-12-accounts',
    name: 'حساب 12 اكستريم',
    subtitle: 'بوابة حسابات النخبة — 12 شخصية إكستريم مطورة مع ميداليات أحداث مميزة',
    price: 419,
    badge: 'فئة 11–20',
    url: '/kamui/pkamui-dev-13',
    image: prodImg(13),
    gallery: [prodImg(13), KAMUI_BANNERS.ex11To20],
    category: 'ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 3,
    sku: 'KM-EX12-PRO',
    specs: {
      os: 'android',
      diamonds: 900,
      fragments: 1050,
      exCount: 12,
      bfCount: 92,
      exCharacters: ['38', '35', '33', '31', '28', '27', '25', '24', '23', '20', '17', '14'],
      rank: 80,
      supportPercent: 162,
      hyperBoost: 34,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX12-PRO', priceDelta: 0, stock: 3 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX12-PRO', priceDelta: 0, stock: 2 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-14',
    slug: 'ex-15-accounts',
    name: 'حساب 15 اكستريم',
    subtitle: 'تشكيلة احترافية من 15 شخصية إكستريم وسبورت 164% لمنافسات SS العالية',
    price: 489,
    regularPrice: 599,
    badge: 'خصم 18%',
    url: '/kamui/pkamui-dev-14',
    image: prodImg(14),
    gallery: [prodImg(14), KAMUI_BANNERS.ex11To20],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 2,
    sku: 'KM-EX15-PRO',
    specs: {
      os: 'ios',
      diamonds: 1150,
      fragments: 1250,
      exCount: 15,
      bfCount: 100,
      exCharacters: [
        '38', '37', '35', '33', '31', '28', '27', '26', '25', '24',
        '23', '22', '20', '19', '17',
      ],
      rank: 86,
      supportPercent: 164,
      hyperBoost: 38,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX15-PRO', priceDelta: 0, stock: 2 },
        { os: 'android', label: 'Android', sku: 'KM-AND-EX15-PRO', priceDelta: 0, stock: 2 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-15',
    slug: 'ex-18-accounts',
    name: 'حساب 18 اكستريم',
    subtitle: '18 شخصية إكستريم بينها أحدث الغوروسي مع 42 هايبر بوست وسبورت 166%',
    price: 579,
    badge: 'قوي جداً',
    url: '/kamui/pkamui-dev-15',
    image: prodImg(15),
    gallery: [prodImg(15), KAMUI_BANNERS.ex11To20],
    category: 'ex',
    featuredGroup: 'selected',
    availability: 'low_stock',
    stockCount: 1,
    sku: 'KM-EX18-PRO',
    specs: {
      os: 'android',
      diamonds: 1450,
      fragments: 1400,
      exCount: 18,
      bfCount: 108,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '32', '31', '30',
        '28', '27', '26', '25', '24', '23', '20', '17', '14',
      ],
      rank: 92,
      supportPercent: 166,
      hyperBoost: 42,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX18-PRO', priceDelta: 0, stock: 1 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX18-PRO', priceDelta: 0, stock: 1 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-16',
    slug: 'ex-20-accounts',
    name: 'حساب 20 اكستريم',
    subtitle: '20 شخصية إكستريم مطورة للماكس مع 1650 حجر وميداليات نادرة كاملة',
    price: 649,
    regularPrice: 799,
    badge: 'خصم 19%',
    url: '/kamui/pkamui-dev-16',
    image: prodImg(16),
    gallery: [prodImg(16), KAMUI_BANNERS.ex11To20, KAMUI_BANNERS.ex21Plus],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'low_stock',
    stockCount: 1,
    sku: 'KM-EX20-PRO',
    specs: {
      os: 'android',
      diamonds: 1850,
      fragments: 1650,
      exCount: 20,
      bfCount: 114,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '31', '30', '28', '27',
        '26', '25', '24', '23', '22', '20', '19', '17', '14', '13',
      ],
      rank: 96,
      supportPercent: 167,
      hyperBoost: 46,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX20-PRO', priceDelta: 0, stock: 1 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX20-PRO', priceDelta: 0, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 5. EX ACCOUNTS 21+ (17–20)
  // =========================================================================
  {
    id: 'kamui-dev-17',
    slug: 'ex-22-accounts',
    name: 'حساب 22 اكستريم',
    subtitle: 'حساب نخبة بـ 22 شخصية إكستريم وسبورت 168% بجميع الألوان',
    price: 749,
    regularPrice: 899,
    badge: 'خصم 17%',
    url: '/kamui/pkamui-dev-17',
    image: prodImg(17),
    gallery: [prodImg(17), KAMUI_BANNERS.ex21Plus],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 2,
    sku: 'KM-EX22-ELITE',
    specs: {
      os: 'ios',
      diamonds: 1600,
      fragments: 1750,
      exCount: 22,
      bfCount: 120,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '32', '31', '30', '29', '28',
        '27', '26', '25', '24', '23', '22', '20', '19', '17', '16', '14',
      ],
      rank: 102,
      supportPercent: 168,
      hyperBoost: 50,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX22-ELITE', priceDelta: 0, stock: 2 },
        { os: 'android', label: 'Android', sku: 'KM-AND-EX22-ELITE', priceDelta: 0, stock: 1 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-18',
    slug: 'ex-25-accounts',
    name: 'حساب 25 اكستريم',
    subtitle: '25 شخصية إكستريم مع 55 هايبر بوست وسبورت 170% وتشكيلة ميداليات أسطورية',
    price: 899,
    badge: 'نخبة +21',
    url: '/kamui/pkamui-dev-18',
    image: prodImg(18),
    gallery: [prodImg(18), KAMUI_BANNERS.ex21Plus],
    category: 'ex',
    featuredGroup: 'selected',
    availability: 'low_stock',
    stockCount: 1,
    sku: 'KM-EX25-ELITE',
    specs: {
      os: 'ios',
      diamonds: 2200,
      fragments: 2050,
      exCount: 25,
      bfCount: 128,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '32', '31', '30', '29',
        '28', '27', '26', '25', '24', '23', '22', '21', '20', '19',
        '18', '17', '16', '14', '13',
      ],
      rank: 108,
      supportPercent: 170,
      hyperBoost: 55,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX25-ELITE', priceDelta: 0, stock: 1 },
        { os: 'android', label: 'Android', sku: 'KM-AND-EX25-ELITE', priceDelta: 0, stock: 1 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-19',
    slug: 'ex-28-accounts',
    name: 'حساب 28 اكستريم',
    subtitle: 'حساب أسطوري بـ 28 شخصية إكستريم — تم بيعه حالياً ويتجدد قريباً',
    price: 1050,
    url: '/kamui/pkamui-dev-19',
    image: prodImg(19),
    gallery: [prodImg(19), KAMUI_BANNERS.ex21Plus],
    category: 'ex',
    featuredGroup: 'selected',
    availability: 'out_of_stock',
    stockCount: 0,
    sku: 'KM-EX28-SOLD',
    specs: {
      os: 'android',
      diamonds: 1900,
      fragments: 2200,
      exCount: 28,
      bfCount: 136,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '32', '31', '30', '29',
        '28', '27', '26', '25', '24', '23', '22', '21', '20', '19',
        '18', '17', '16', '15', '14', '13', '12', '11',
      ],
      rank: 114,
      supportPercent: 171,
      hyperBoost: 62,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX28-SOLD', priceDelta: 0, stock: 0 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX28-SOLD', priceDelta: 0, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-20',
    slug: 'ex-30-accounts',
    name: 'حساب 30 اكستريم',
    subtitle: 'قمة حسابات متجر كاموي — 30 شخصية إكستريم مع 2400 حجر وسبورت 172%',
    price: 1199,
    regularPrice: 1450,
    badge: 'عرض النخبة',
    url: '/kamui/pkamui-dev-20',
    image: prodImg(20),
    gallery: [prodImg(20), KAMUI_BANNERS.ex21Plus, KAMUI_BANNERS.hero],
    category: 'ex',
    featuredGroup: 'offers',
    availability: 'low_stock',
    stockCount: 1,
    sku: 'KM-EX30-LEGEND',
    specs: {
      os: 'android',
      diamonds: 2800,
      fragments: 2400,
      exCount: 30,
      bfCount: 142,
      exCharacters: [
        '38', '37', '36', '35', '34', '33', '32', '31', '30', '29',
        '28', '27', '26', '25', '24', '23', '22', '21', '20', '19',
        '18', '17', '16', '15', '14', '13', '12', '11', '09', '06',
      ],
      rank: 118,
      supportPercent: 172,
      hyperBoost: 68,
      transferMethod: 'Transfer ID (يعمل على Android و iOS)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-EX30-LEGEND', priceDelta: 0, stock: 1 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-EX30-LEGEND', priceDelta: 0, stock: 1 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 6. ANDROID GEMS + EX (21–24)
  // =========================================================================
  {
    id: 'kamui-dev-21',
    slug: 'gunko-2500-gems-android',
    name: 'حساب غونكو + 2500 جوهرة | أندرويد',
    subtitle: 'أحدث إكستريم غونكو مع 2500 جوهرة و750 حجر تطوير لأجهزة أندرويد',
    price: 129,
    badge: 'جديد EX',
    url: '/kamui/pkamui-dev-21',
    image: prodImg(21),
    gallery: [prodImg(21), KAMUI_BANNERS.androidGemsEx, '/assets/kamui/ex/38.webp'],
    category: 'gems-ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 5,
    sku: 'KM-AND-GUNKO-2500',
    specs: {
      os: 'android',
      diamonds: 2500,
      fragments: 750,
      exCount: 1,
      bfCount: 30,
      exCharacters: ['38'],
      rank: 28,
      supportPercent: 132,
      hyperBoost: 2,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-GUNKO-2500', priceDelta: 0, stock: 5 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-GUNKO-2500', priceDelta: 12, stock: 0 },
      ],
      starterCharacters: [
        { exId: '38', nameAr: 'غونكو (الأساسي)', priceDelta: 0, available: true },
        { exId: '35', nameAr: 'إضافة بوني نيكا', priceDelta: 40, available: true },
        { exId: '33', nameAr: 'إضافة زورو وسانجي', priceDelta: 45, available: true },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-22',
    slug: 'bonney-3500-gems-android',
    name: 'حساب بوني + 3500 جوهرة | أندرويد',
    subtitle: 'بوني (نيكا) مع 3500 جوهرة و900 حجر تطوير جاهزة للانطلاق على أندرويد',
    price: 145,
    badge: 'جواهر + EX',
    url: '/kamui/pkamui-dev-22',
    image: prodImg(22),
    gallery: [prodImg(22), KAMUI_BANNERS.androidGemsEx, '/assets/kamui/ex/35.webp'],
    category: 'gems-ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 4,
    sku: 'KM-AND-BONNEY-3500',
    specs: {
      os: 'android',
      diamonds: 3500,
      fragments: 900,
      exCount: 1,
      bfCount: 34,
      exCharacters: ['35'],
      rank: 31,
      supportPercent: 135,
      hyperBoost: 4,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-BONNEY-3500', priceDelta: 0, stock: 4 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-BONNEY-3500', priceDelta: 12, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-23',
    slug: 'nusjuro-4000-gems-android',
    name: 'حساب ناسجورو + 4000 جوهرة | أندرويد',
    subtitle: 'إيثانبارون نصجورو مع 4000 جوهرة و1050 حجر تطوير لأجهزة أندرويد',
    price: 159,
    badge: 'مميز',
    url: '/kamui/pkamui-dev-23',
    image: prodImg(23),
    gallery: [prodImg(23), KAMUI_BANNERS.androidGemsEx, '/assets/kamui/ex/32.webp'],
    category: 'gems-ex',
    featuredGroup: 'selected',
    availability: 'in_stock',
    stockCount: 4,
    sku: 'KM-AND-NUSJ-4000',
    specs: {
      os: 'android',
      diamonds: 4000,
      fragments: 1050,
      exCount: 1,
      bfCount: 36,
      exCharacters: ['32'],
      rank: 33,
      supportPercent: 138,
      hyperBoost: 4,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-NUSJ-4000', priceDelta: 0, stock: 4 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-NUSJ-4000', priceDelta: 12, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-24',
    slug: 'zoro-sanji-5000-gems-android',
    name: 'حساب زورو وسانجي + 5000 جوهرة | أندرويد',
    subtitle: 'ثنائي زورو وسانجي EX مع 5000 جوهرة و1200 حجر لأجهزة أندرويد',
    price: 179,
    regularPrice: 215,
    badge: 'خصم 17%',
    url: '/kamui/pkamui-dev-24',
    image: prodImg(24),
    gallery: [prodImg(24), KAMUI_BANNERS.androidGemsEx, '/assets/kamui/ex/33.webp'],
    category: 'gems-ex',
    featuredGroup: 'selected',
    availability: 'in_stock',
    stockCount: 3,
    sku: 'KM-AND-ZRSJ-5000',
    specs: {
      os: 'android',
      diamonds: 5000,
      fragments: 1200,
      exCount: 1,
      bfCount: 40,
      exCharacters: ['33'],
      rank: 36,
      supportPercent: 142,
      hyperBoost: 6,
      transferMethod: 'Transfer ID (أندرويد فقط)',
    },
    variants: {
      platforms: [
        { os: 'android', label: 'Android', sku: 'KM-AND-ZRSJ-5000', priceDelta: 0, stock: 3 },
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-ZRSJ-5000', priceDelta: 15, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },

  // =========================================================================
  // 7. IPHONE GEMS + EX (25–28)
  // =========================================================================
  {
    id: 'kamui-dev-25',
    slug: 'ju-peter-2500-gems-iphone',
    name: 'حساب جو بيتر + 2500 جوهرة | آيفون',
    subtitle: 'جو بيتر (الغوروسي) مع 2500 جوهرة و750 حجر تطوير لأجهزة آيفون iOS',
    price: 135,
    badge: 'جديد الغوروسي',
    url: '/kamui/pkamui-dev-25',
    image: prodImg(25),
    gallery: [prodImg(25), KAMUI_BANNERS.iphoneGemsEx, '/assets/kamui/ex/37.webp'],
    category: 'gems-ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 4,
    sku: 'KM-IOS-JUP-2500',
    specs: {
      os: 'ios',
      diamonds: 2500,
      fragments: 750,
      exCount: 1,
      bfCount: 30,
      exCharacters: ['37'],
      rank: 29,
      supportPercent: 132,
      hyperBoost: 2,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-JUP-2500', priceDelta: 0, stock: 4 },
        { os: 'android', label: 'Android', sku: 'KM-AND-JUP-2500', priceDelta: -8, stock: 0 },
      ],
      starterCharacters: [
        { exId: '37', nameAr: 'جو بيتر (الأساسي)', priceDelta: 0, available: true },
        { exId: '36', nameAr: 'إضافة واركوري EX', priceDelta: 45, available: true },
        { exId: '38', nameAr: 'إضافة غونكو EX', priceDelta: 55, available: false },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-26',
    slug: 'warcury-3500-gems-iphone',
    name: 'حساب واركوري + 3500 جوهرة | آيفون',
    subtitle: 'واركوري (الغوروسي) مع 3500 جوهرة و950 حجر تطوير لأجهزة آيفون iOS',
    price: 155,
    badge: 'جواهر + EX',
    url: '/kamui/pkamui-dev-26',
    image: prodImg(26),
    gallery: [prodImg(26), KAMUI_BANNERS.iphoneGemsEx, '/assets/kamui/ex/36.webp'],
    category: 'gems-ex',
    featuredGroup: 'latest',
    availability: 'in_stock',
    stockCount: 3,
    sku: 'KM-IOS-WARC-3500',
    specs: {
      os: 'ios',
      diamonds: 3500,
      fragments: 950,
      exCount: 1,
      bfCount: 35,
      exCharacters: ['36'],
      rank: 32,
      supportPercent: 136,
      hyperBoost: 4,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-WARC-3500', priceDelta: 0, stock: 3 },
        { os: 'android', label: 'Android', sku: 'KM-AND-WARC-3500', priceDelta: -8, stock: 0 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-27',
    slug: 'law-4000-gems-iphone',
    name: 'حساب لاو + 4000 جوهرة | آيفون',
    subtitle: 'ترافالغار لاو EX مع 4000 جوهرة و1050 حجر تطوير بسعر مخفض لأجهزة iOS',
    price: 159,
    regularPrice: 195,
    badge: 'خصم 18%',
    url: '/kamui/pkamui-dev-27',
    image: prodImg(27),
    gallery: [prodImg(27), KAMUI_BANNERS.iphoneGemsEx, '/assets/kamui/ex/30.webp'],
    category: 'gems-ex',
    featuredGroup: 'offers',
    availability: 'in_stock',
    stockCount: 4,
    sku: 'KM-IOS-LAW-4000',
    specs: {
      os: 'ios',
      diamonds: 4000,
      fragments: 1050,
      exCount: 1,
      bfCount: 38,
      exCharacters: ['30'],
      rank: 34,
      supportPercent: 140,
      hyperBoost: 5,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-LAW-4000', priceDelta: 0, stock: 4 },
        { os: 'android', label: 'Android', sku: 'KM-AND-LAW-4000', priceDelta: -10, stock: 2 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
  {
    id: 'kamui-dev-28',
    slug: 'teach-4500-gems-iphone',
    name: 'حساب تيتش + 4500 جوهرة | آيفون',
    subtitle: 'اللحية السوداء V2 مع 4500 جوهرة و1150 حجر تطوير لأجهزة آيفون iOS',
    price: 175,
    badge: 'مميز iOS',
    url: '/kamui/pkamui-dev-28',
    image: prodImg(28),
    gallery: [prodImg(28), KAMUI_BANNERS.iphoneGemsEx, '/assets/kamui/ex/31.webp'],
    category: 'gems-ex',
    featuredGroup: 'selected',
    availability: 'low_stock',
    stockCount: 2,
    sku: 'KM-IOS-BB2-4500',
    specs: {
      os: 'ios',
      diamonds: 4500,
      fragments: 1150,
      exCount: 1,
      bfCount: 42,
      exCharacters: ['31'],
      rank: 38,
      supportPercent: 144,
      hyperBoost: 8,
      transferMethod: 'Transfer ID (آيفون iOS فقط)',
    },
    variants: {
      platforms: [
        { os: 'ios', label: 'iOS / iPhone', sku: 'KM-IOS-BB2-4500', priceDelta: 0, stock: 2 },
        { os: 'android', label: 'Android', sku: 'KM-AND-BB2-4500', priceDelta: -10, stock: 3 },
      ],
      deliveryPlans: DEFAULT_DELIVERY_PLANS,
    },
  },
];

/** Backwards-compatible alias used across catalog & PDP components. */
export const KAMUI_ALL_DEV_PRODUCTS: KamuiDevFixtureProduct[] = KAMUI_DEV_PRODUCTS;

const RAIL_ID_MAP: Record<'latest' | 'featured' | 'offers', string[]> = {
  // 8-item diverse slice across Gems, EX, and Gems+EX
  latest: [
    'kamui-dev-21',
    'kamui-dev-25',
    'kamui-dev-3',
    'kamui-dev-7',
    'kamui-dev-9',
    'kamui-dev-22',
    'kamui-dev-26',
    'kamui-dev-13',
  ],
  // 8-item featured slice spanning top Gems, EX tiers, and Gems+EX
  featured: [
    'kamui-dev-24',
    'kamui-dev-28',
    'kamui-dev-11',
    'kamui-dev-15',
    'kamui-dev-18',
    'kamui-dev-4',
    'kamui-dev-8',
    'kamui-dev-23',
  ],
  // 8-item discounted slice across categories
  offers: [
    'kamui-dev-2',
    'kamui-dev-6',
    'kamui-dev-10',
    'kamui-dev-12',
    'kamui-dev-14',
    'kamui-dev-16',
    'kamui-dev-17',
    'kamui-dev-27',
  ],
};

/**
 * Returns crisp 8-item curated slices across categories for homepage product rails.
 * Accepts both `'featured'` and Salla's `'selected'` alias.
 */
export function getKamuiRailProducts(rail: KamuiRailKey): KamuiDevFixtureProduct[] {
  const key = rail === 'selected' ? 'featured' : rail;
  const ids = RAIL_ID_MAP[key];
  return ids
    .map((id) => KAMUI_DEV_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is KamuiDevFixtureProduct => Boolean(p));
}

export const KAMUI_DEV_FIXTURES: Record<'latest' | 'selected' | 'offers', KamuiDevFixtureProduct[]> = {
  latest: getKamuiRailProducts('latest'),
  selected: getKamuiRailProducts('featured'),
  offers: getKamuiRailProducts('offers'),
};

export function findKamuiDevProduct(id: string): KamuiDevFixtureProduct | undefined {
  return KAMUI_DEV_PRODUCTS.find((p) => p.id === id || p.slug === id);
}
