import { useEffect, useState } from 'react';
import type { Filter, ProductListFilters } from '@salla.sa/twilight-theme-engine/api/product';
import { KAMUI_EX_CHARACTERS, KAMUI_LINKS } from '../../home/kamui/kamuiAssets';

const sameWord = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

/** The characters whose search word is `query`. Several share one word (three Shanks, two Zoro…). */
export function charactersForQuery(query: string): string[] {
  const word = sameWord(query);
  if (!word) return [];
  return KAMUI_EX_CHARACTERS.filter((c) => sameWord(c.query) === word).map((c) => c.id);
}

/** The last tapped character, to tell apart those that share one search word. */
const PICKED_KEY = 'kamui_ex_pick';

export function rememberCharacter(id: string) {
  try {
    window.sessionStorage.setItem(PICKED_KEY, id);
  } catch {
    /* private mode */
  }
}

/** Read again for each search (`query`), after mount. */
export function usePickedCharacter(query: string): string | null {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    try {
      setPicked(window.sessionStorage.getItem(PICKED_KEY));
    } catch {
      /* private mode */
    }
  }, [query]);
  return picked;
}

/** `/…/c123` → `123`. */
export const categoryIdOf = (path: string) => path.match(/\/c(\d+)\/?$/)?.[1];

/** Sections that sell no accounts, so picking a character makes no sense there. */
const NO_CHARACTERS = [KAMUI_LINKS.tickets, KAMUI_LINKS.custom, KAMUI_LINKS.followers].map(
  categoryIdOf
);

export const hasExPicker = (categoryId: string | undefined) =>
  !categoryId || !NO_CHARACTERS.includes(categoryId);

/** What `<salla-filters>`' own `removeFilter()` takes. */
export interface FilterRef {
  key: string;
  type?: string;
  value?: string | number;
  variantKey?: string;
}

export interface AppliedFilter {
  group: string;
  value: string;
  ref: FilterRef;
}

/**
 * The visitor's selection in words, one entry per chosen value. `definitions` is what Salla
 * sent for this page; a value it does not know (an old link) has no name to show and is left out.
 */
export function listAppliedFilters(
  definitions: Filter[] | undefined,
  applied: ProductListFilters | null,
  ownCategoryId?: string
): AppliedFilter[] {
  const found: AppliedFilter[] = [];
  const nameOf = (filter: Filter, value: unknown) =>
    filter.key === 'rating'
      ? `${value} ★`
      : filter.values?.find((v) => String(v.key || v.value) === String(value))?.value;

  for (const [key, selected] of Object.entries(applied ?? {})) {
    if (key === 'variants') {
      for (const [variantKey, value] of Object.entries(selected as Record<string, string>)) {
        const filter = definitions?.find((f) => f.type === 'variants' && f.key === variantKey);
        const name = filter && nameOf(filter, value);
        if (name) {
          found.push({
            group: filter.label ?? variantKey,
            value: name,
            ref: { key, type: 'variants', variantKey, value },
          });
        }
      }
      continue;
    }

    const filter = definitions?.find((f) => f.key === key);
    if (!filter) continue;
    const group = filter.label ?? key;

    if (selected && typeof selected === 'object' && !Array.isArray(selected)) {
      const { min, max } = selected as { min?: string; max?: string };
      found.push({ group, value: `${min} – ${max}`, ref: { key, type: 'range' } });
      continue;
    }
    for (const value of Array.isArray(selected) ? selected : [selected]) {
      // Salla lists the page's own category among the filters; it is not a choice.
      if (key === 'category_id' && !Array.isArray(selected) && String(value) === ownCategoryId) {
        continue;
      }
      const name = nameOf(filter, value);
      if (name) found.push({ group, value: name, ref: { key, type: filter.type, value } });
    }
  }
  return found;
}
