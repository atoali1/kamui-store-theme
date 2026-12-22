import type { PanelOption } from '../common/ProductOptionsPanel';

/** Options where the shopper picks exactly one of the listed values. */
const SINGLE_CHOICE = new Set(['single-option', 'radio', 'color', 'thumbnail']);

type Detail = NonNullable<PanelOption['details']>[number] & { is_out?: boolean };

/**
 * The options with the first available value picked where Salla needs one and the merchant set no
 * default, so a price shows and the product can be added at once. Optional extras stay unpicked:
 * they can cost more, so only the shopper adds them.
 */
export function withFirstChoice(options: PanelOption[]): PanelOption[] {
  return options.map((option) => {
    const details = option.details as Detail[] | undefined;
    if (
      !option.required ||
      option.visibility_condition ||
      !SINGLE_CHOICE.has(option.type ?? '') ||
      !details?.length ||
      details.some((detail) => detail.is_selected || Number(detail.is_default) === 1)
    ) {
      return option;
    }
    const first = details.findIndex((detail) => !detail.is_out);
    if (first < 0) return option;
    return {
      ...option,
      details: details.map((detail, index) =>
        index === first ? { ...detail, is_default: 1 } : detail
      ),
    };
  });
}
