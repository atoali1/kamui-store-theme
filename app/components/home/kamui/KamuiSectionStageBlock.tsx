import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import {
  readBool,
  readChoice,
  readCollection,
  readText,
  readUrl,
} from '../../../lib/theme/settingsValue';
import { KAMUI_LINKS, KAMUI_STAGE_ART, type KamuiArt } from './kamuiAssets';
import { OVERLAPS, readRadius, readRatio } from './kamuiBlockOptions';
import {
  KamuiCategoryGrid,
  KAMUI_CATEGORY_PRESET_META,
  type KamuiCategoryItem,
  type KamuiCategoryPreset,
} from './KamuiCategoryBanner';
import { KamuiSectionStage } from './KamuiSectionStage';

export const KAMUI_STAGE_PRESETS = ['gems', 'ex-tiers', 'gems-ex', 'custom'] as const;
export type KamuiStagePreset = (typeof KAMUI_STAGE_PRESETS)[number];

interface StagePresetDef {
  /** Locale key of the section's name. */
  titleKey: string;
  art: KamuiArt;
  /** Page opened from the artwork itself. */
  url?: string;
  columns: 2 | 3;
  cards: Exclude<KamuiCategoryPreset, 'custom'>[];
}

/** The built-in sections: every empty field of a stage block falls back to these. */
export const KAMUI_STAGE_PRESET_DEFS: Record<Exclude<KamuiStagePreset, 'custom'>, StagePresetDef> = {
  gems: {
    titleKey: 'kamui.stage.gems',
    art: KAMUI_STAGE_ART.gems,
    url: KAMUI_LINKS.gemsAll,
    columns: 2,
    cards: ['android-gems', 'iphone-gems'],
  },
  'ex-tiers': {
    titleKey: 'kamui.stage.ex_tiers',
    art: KAMUI_STAGE_ART.exTiers,
    url: KAMUI_LINKS.exAll,
    columns: 3,
    cards: ['ex-1-10', 'ex-11-20', 'ex-21-plus'],
  },
  'gems-ex': {
    titleKey: 'kamui.stage.gems_ex',
    art: KAMUI_STAGE_ART.gemsEx,
    columns: 2,
    cards: ['android-gems-ex', 'iphone-gems-ex'],
  },
};

const COLUMN_CHOICES = ['default', '1', '2', '3', '4'] as const;

interface StageCard extends Record<string, unknown> {
  image?: string;
  image_dark?: string;
  mobile_image?: string;
  mobile_image_dark?: string;
  url?: unknown;
  alt?: unknown;
}

/**
 * Builds the card list: the merchant's cards when the collection has any (each empty
 * image or link falls back to the preset card at the same position), else the preset's
 * built-in cards.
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
      url: readUrl(card.url) || meta?.url || KAMUI_LINKS.offers,
      enable_animation: enableAnimation,
    };
  });
}

export interface KamuiSectionStageBlockProps {
  data?: Record<string, unknown>;
}

/**
 * Home block `kamui-section-stage`: section artwork with category cards over its lower part
 * (the Gems, EX tiers and Gems + EX sections of the Kamui homepage).
 */
export function KamuiSectionStageBlock({ data }: KamuiSectionStageBlockProps) {
  const { t, locale } = useTranslation();
  const presetKey = readChoice(data?.preset, KAMUI_STAGE_PRESETS, 'gems');
  const preset = presetKey !== 'custom' ? KAMUI_STAGE_PRESET_DEFS[presetKey] : undefined;

  const title = readText(data?.title, preset ? t(preset.titleKey) : '', locale);
  const cards = resolveStageCards(
    preset?.cards ?? [],
    readCollection<StageCard>(data?.cards),
    readBool(data?.enable_animation, true)
  );
  if (!cards.length && !title) return null;

  const columnsDesktop = readChoice(data?.columns_desktop, COLUMN_CHOICES, 'default');
  const columnsMobile = readChoice(data?.columns_mobile, COLUMN_CHOICES, 'default');
  const baseColumns = (preset?.columns ?? Math.min(4, Math.max(1, cards.length))) as 1 | 2 | 3 | 4;

  return (
    <KamuiSectionStage
      id={readText(data?.anchor_id, '') || undefined}
      tone={presetKey}
      title={title}
      subtitle={readText(data?.subtitle, '', locale) || undefined}
      kicker={readText(data?.kicker, '', locale) || undefined}
      data={data}
      art={preset?.art}
      artAlt={readText(data?.bg_alt, '', locale) || undefined}
      url={readUrl(data?.url, preset?.url ?? '') || undefined}
      showTitle={readBool(data?.show_title, false)}
      overlap={readChoice(data?.overlap, OVERLAPS, 'default')}
    >
      <KamuiCategoryGrid
        columns={baseColumns}
        embedded
        ariaLabel={title}
        items={cards}
        columnsDesktop={columnsDesktop !== 'default' ? Number(columnsDesktop) : undefined}
        columnsMobile={columnsMobile !== 'default' ? Number(columnsMobile) : undefined}
        ratio={readRatio(data?.card_ratio) || undefined}
        ratioMobile={readRatio(data?.card_ratio_mobile) || undefined}
        radius={readRadius(data?.card_radius) || undefined}
      />
    </KamuiSectionStage>
  );
}
