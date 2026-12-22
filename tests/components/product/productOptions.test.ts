import { describe, it, expect } from 'vitest';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { withFirstChoice } from '../../../app/components/product/productOptions';

const option = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  type: 'single-option',
  required: true,
  details: [
    { id: 11, name: 'A', is_out: true, is_default: 0 },
    { id: 12, name: 'B', is_out: false, is_default: 0 },
    { id: 13, name: 'C', is_out: false, is_default: 0 },
  ],
  ...overrides,
});

const selected = (options: unknown) =>
  (withFirstChoice(options as Product['options']) as unknown as ReturnType<typeof option>[])[0]
    .details.filter((detail) => detail.is_default)
    .map((detail) => detail.id);

describe('withFirstChoice', () => {
  it('picks the first value in stock of a required single choice', () => {
    expect(selected([option()])).toEqual([12]);
  });

  it('leaves an optional choice open, since it may cost more', () => {
    expect(selected([option({ required: false })])).toEqual([]);
  });

  it("keeps the merchant's own default", () => {
    const details = option().details.map((detail) => ({
      ...detail,
      is_default: detail.id === 13 ? 1 : 0,
    }));
    expect(selected([option({ details })])).toEqual([13]);
  });
});
