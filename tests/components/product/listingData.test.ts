import { describe, expect, it } from 'vitest';
import {
  categoryIdOf,
  charactersForQuery,
  hasExPicker,
  listAppliedFilters,
} from '../../../app/components/product/listing/listingData';
import { KAMUI_EX_CHARACTERS, KAMUI_LINKS } from '../../../app/components/home/kamui/kamuiAssets';

describe('character strip', () => {
  it('finds the characters of a search, whatever the spacing', () => {
    const { id, query } = KAMUI_EX_CHARACTERS[0];
    expect(charactersForQuery(`  ${query} `)).toContain(id);
    expect(charactersForQuery('')).toEqual([]);
    expect(charactersForQuery('zzzz')).toEqual([]);
  });

  it('stays away from the sections that sell no accounts', () => {
    expect(hasExPicker(categoryIdOf(KAMUI_LINKS.tickets))).toBe(false);
    expect(hasExPicker(categoryIdOf(KAMUI_LINKS.exAll))).toBe(true);
    expect(hasExPicker(undefined)).toBe(true);
  });
});

describe('listAppliedFilters', () => {
  const definitions = [
    { key: 'category_id', label: 'Category', type: 'values', values: [{ key: '5', value: 'EX' }] },
    { key: 'price', label: 'Price', type: 'range', min: 0, max: 900 },
    { key: '77', label: 'Platform', type: 'variants', values: [{ value: 'iOS' }] },
  ] as never;

  it('names every choice and says how to remove it', () => {
    const applied = {
      category_id: ['5'],
      price: { min: '100', max: '500' },
      variants: { '77': 'iOS' },
    } as never;
    expect(listAppliedFilters(definitions, applied)).toEqual([
      { group: 'Category', value: 'EX', ref: { key: 'category_id', type: 'values', value: '5' } },
      { group: 'Price', value: '100 – 500', ref: { key: 'price', type: 'range' } },
      {
        group: 'Platform',
        value: 'iOS',
        ref: { key: 'variants', type: 'variants', variantKey: '77', value: 'iOS' },
      },
    ]);
  });

  it("leaves out the page's own category and values Salla does not know", () => {
    expect(listAppliedFilters(definitions, { category_id: '5' } as never, '5')).toEqual([]);
    expect(listAppliedFilters(definitions, { category_id: ['9'] } as never)).toEqual([]);
    expect(listAppliedFilters(definitions, null)).toEqual([]);
  });
});
