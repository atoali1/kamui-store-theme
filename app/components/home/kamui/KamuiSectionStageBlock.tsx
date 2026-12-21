import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import {
  readBool,
  readChoice,
  readCollection,
  readText,
  readUrl,
} from '../../../lib/theme/settingsValue';
import { KAMUI_SECTION_BGS } from './kamuiAssets';
import { OVERLAPS, ratioNumber, readRadius, readRatio } from './kamuiBlockOptions';
import {
  KamuiCategoryGrid,
  KAMUI_CATEGORY_PRESET_META,
  type KamuiCategoryItem,
  type KamuiCategoryPreset,
} from './KamuiCategoryBanner';
import {
  KamuiSectionStage,
  type KamuiStageGeometry,
  type KamuiStageLayout,
  type KamuiStageTone,
} from './KamuiSectionStage';

export const KAMUI_STAGE_PRESETS = ['gems', 'ex-tiers', 'gems-ex', 'custom'] as const;
export type KamuiStagePreset = (typeof KAMUI_STAGE_PRESETS)[number];

interface StagePresetDef {
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  background?: string;
  columns: 1 | 2 | 3 | 4;
  cards: Exclude<KamuiCategoryPreset, 'custom'>[];
  /** Built-in layout (`layout: default`). */
  layout?: KamuiStageLayout;
  /** object-position that puts the built-in artwork's title into the visible band. */
  artPosition?: string;
}

/** The built-in Kamui sections — every empty field of a stage block falls back to these. */
export const KAMUI_STAGE_PRESET_DEFS: Record<Exclude<KamuiStagePreset, 'custom'>, StagePresetDef> = {
  gems: {
    titleAr: 'حسابات الجواهر',
    titleEn: 'Gem Accounts',
    background: KAMUI_SECTION_BGS.gems,
    columns: 2,
    cards: ['android-gems', 'iphone-gems'],
    layout: 'cards-top',
    // The built-in 1920×700 art has its title at ~46% height: lift it into the
    // band under the cards of the 1920×400 cards-top backdrop.
    artPosition: '50% 12%',
  },
  'ex-tiers': {
    titleAr: 'حسابات الاكستريم',
    titleEn: 'EX Accounts',
    background: KAMUI_SECTION_BGS.exTiers,
    columns: 3,
    cards: ['ex-1-10', 'ex-11-20', 'ex-21-plus'],
  },
  'gems-ex': {
    titleAr: 'حسابات جواهر + اكستريم',
    titleEn: 'Gems + EX Accounts',
    subtitleAr: 'حسابات تجمع بين الجواهر وشخصيات الإكستريم للأندرويد والآيفون',
    subtitleEn: 'Accounts combining Rainbow Diamonds & Extreme characters for Android and iOS',
    columns: 2,
    cards: ['android-gems-ex', 'iphone-gems-ex'],
  },
};

const COLUMN_CHOICES = ['default', '1', '2', '3', '4'] as const;
const LAYOUT_CHOICES = ['default', 'overlap', 'cards-top'] as const;
const COVER_BY_OVERLAP = { none: 0, small: 0.3, default: 0.5, large: 0.8 } as const;

/** cards-top defaults: compact 3.2:1 strips on tablet/desktop, near-square 10:11 on phones. */
export const KAMUI_CARDS_TOP_DEFAULTS = { cardRatioDesktop: 3.2, cardRatioMobile: 10 / 11 } as const;

interface StageCard extends Record<string, unknown> {
  image?: string;
  image_dark?: string;
  mobile_image?: string;
  mobile_image_dark?: string;
  url?: unknown;
  alt?: unknown;
}

/**
 * Builds the card list: the merchant's cards when the collection has any (each
 * empty image/link falling back to the preset card at the same position), else
 * the preset's built-in cards.
 */
export function resolveStageCards(
  presetCards: Exclude<KamuiCategoryPreset, 'custom'>[],
  cards: StageCard[],
  enableAnimation: boolean
): KamuiCategoryItem[] {
  if (!cards.length) {
    return presetCards.map((preset) => ({ preset, enable_animation: enableAnimation }));
  }
  return cards.map((card, i) => {
    const preset = presetCards[i];
    const meta = preset ? KAMUI_CATEGORY_PRESET_META[preset] : undefined;
    const image = readUrl(card.image);
    return {
      ...card,
      // A card with its own artwork is custom; an empty one keeps the preset's art.
      preset: meta && !image ? preset : 'custom',
      image: image || meta?.image || '',
      url: readUrl(card.url) || meta?.url || '/products',
      enable_animation: enableAnimation,
    };
  });
}

export interface KamuiSectionStageBlockProps {
  data?: Record<string, unknown>;
}

/**
 * Home block `kamui-section-stage`: a panoramic section background with
 * category cards overlapping its lower edge (the Gems, EX tiers and Gems + EX
 * sections of the Kamui homepage).
 */
export function KamuiSectionStageBlock({ data }: KamuiSectionStageBlockProps) {
  const { locale } = useTranslation();
  const isEn = locale === 'en';
  const presetKey = readChoice(data?.preset, KAMUI_STAGE_PRESETS, 'gems');
  const preset = presetKey !== 'custom' ? KAMUI_STAGE_PRESET_DEFS[presetKey] : undefined;
  const enableAnimation = readBool(data?.enable_animation, true);

  const title = readText(data?.title, preset ? (isEn ? preset.titleEn : preset.titleAr) : '', locale);
  const subtitle = readText(
    data?.subtitle,
    preset ? ((isEn ? preset.subtitleEn : preset.subtitleAr) ?? '') : '',
    locale
  );
  const cards = resolveStageCards(
    preset?.cards ?? [],
    readCollection<StageCard>(data?.cards),
    enableAnimation
  );
  if (!cards.length && !title) return null;

  const background = readUrl(data?.bg_image, preset?.background ?? '');
  const columnsChoice = readChoice(data?.columns_desktop, COLUMN_CHOICES, 'default');
  const mobileChoice = readChoice(data?.columns_mobile, COLUMN_CHOICES, 'default');
  const baseColumns = (preset?.columns ?? Math.min(4, Math.max(1, cards.length))) as 1 | 2 | 3 | 4;

  const layoutChoice = readChoice(data?.layout, LAYOUT_CHOICES, 'default');
  const layout: KamuiStageLayout =
    layoutChoice === 'default' ? (preset?.layout ?? 'overlap') : layoutChoice;
  const cardsTop = layout === 'cards-top';
  const overlap = readChoice(data?.overlap, OVERLAPS, 'default');
  const cardRatio = readRatio(data?.card_ratio);
  const cardRatioMobile = readRatio(data?.card_ratio_mobile);
  const usesBuiltInArt =
    !!preset?.background && background === preset.background && !readUrl(data?.bg_image_mobile);
  const geometry: KamuiStageGeometry | undefined = cardsTop
    ? {
        cardRatioDesktop: ratioNumber(cardRatio, KAMUI_CARDS_TOP_DEFAULTS.cardRatioDesktop),
        cardRatioMobile: ratioNumber(cardRatioMobile, KAMUI_CARDS_TOP_DEFAULTS.cardRatioMobile),
        columnsDesktop: columnsChoice !== 'default' ? Number(columnsChoice) : baseColumns,
        columnsMobile: mobileChoice !== 'default' ? Number(mobileChoice) : Math.min(2, baseColumns),
        cover: COVER_BY_OVERLAP[overlap],
        artPosition: usesBuiltInArt ? preset?.artPosition : undefined,
      }
    : undefined;

  return (
    <KamuiSectionStage
      id={readText(data?.anchor_id, '') || undefined}
      tone={presetKey === 'custom' ? 'custom' : presetKey}
      title={title}
      subtitle={subtitle || undefined}
      kicker={readText(data?.kicker, 'KAMUI STORE', locale)}
      backgroundImage={background || undefined}
      darkBackgroundImage={readUrl(data?.bg_image_dark) || null}
      mobileBackgroundImage={readUrl(data?.bg_image_mobile) || null}
      mobileDarkBackgroundImage={readUrl(data?.bg_image_mobile_dark) || null}
      backgroundAlt={readText(data?.bg_alt, '', locale) || undefined}
      overlap={overlap}
      parallax={enableAnimation}
      layout={layout}
      geometry={geometry}
    >
      <KamuiCategoryGrid
        columns={baseColumns}
        embedded
        ariaLabel={title}
        items={cards}
        columnsDesktop={columnsChoice !== 'default' ? Number(columnsChoice) : undefined}
        columnsMobile={mobileChoice !== 'default' ? Number(mobileChoice) : undefined}
        // cards-top sizes its cards from the stage geometry (both breakpoints).
        ratio={cardsTop ? undefined : cardRatio || undefined}
        radius={readRadius(data?.card_radius) || undefined}
      />
    </KamuiSectionStage>
  );
}
