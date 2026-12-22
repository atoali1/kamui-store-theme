import { describe, expect, it } from 'vitest';
import {
  describeAccountFilter,
  isFiltering,
  matchesAccountFilter,
  NO_FILTER,
  readAccountFacts,
  withoutChoice,
} from '../../../app/components/product/listing/accountFilter';

const item = (name: string, extra: object = {}) =>
  ({ id: 1, name, price: 100, sale_price: 80, is_out_of_stock: false, ...extra }) as never;

describe('readAccountFacts', () => {
  it("reads the store's own product names", () => {
    expect(
      readAccountFacts(
        item('5000/5400 جوهره وبكج الدعم مفتوح كامل و 300/600 حجر ذهبي للايفون')
      )
    ).toMatchObject({ os: ['ios'], gems: 5000, stones: 300, ex: undefined, support: undefined });
    expect(readAccountFacts(item('12 اكستريم 9 ماكس و 397 حجر'))).toMatchObject({
      os: [],
      ex: 12,
      stones: 397,
      gems: undefined,
    });
    expect(readAccountFacts(item('6 اكستريمات ماكس 3 فل هايبر!! 337 حجر')).ex).toBe(6);
  });

  it('reads the description too, in Arabic digits and other spellings', () => {
    const facts = readAccountFacts(
      item('حساب أندرويد', {
        description: '<p>٥,٠٠٠ جوهرة</p><p>رتبة: 25</p><p>نسبة الدعم 115%</p><p>22 BF</p>',
      })
    );
    expect(facts).toMatchObject({ os: ['android'], gems: 5000, rank: 25, support: 115, bf: 22 });
  });
});

describe('Hyper Boost', () => {
  const hyper = (name: string, promotion_title = '') =>
    readAccountFacts(item(name, { promotion_title })).hyper;

  it('reads the amount, also from the promotion text', () => {
    expect(hyper('6 اكستريمات ماكس 3 فل هايبر!! 337 حجر', '94 هايبر بوست!  59%')).toBe(94);
    expect(hyper('حساب Hyper-Boost: 40')).toBe(40);
  });

  it('keeps accounts with the chosen amount or more, and 0 keeps all', () => {
    const account = item('حساب 94 هايبر بوست');
    const at = (amount: number) => ({ ...NO_FILTER, min: { hyper: amount } });
    expect(matchesAccountFilter(account, at(90))).toBe(true);
    expect(matchesAccountFilter(account, at(95))).toBe(false);
    expect(matchesAccountFilter(item('5 اكستريمات'), at(5))).toBe(false);
    expect(isFiltering(at(0))).toBe(false);
    const [chip] = describeAccountFilter(at(90), (key) => key);
    expect(chip).toMatchObject({ value: '90 kamui.filter.or_more', ref: { key: 'hyper' } });
    expect(isFiltering(withoutChoice(at(90), 'hyper'))).toBe(false);
  });

  it('takes neither full-hyper characters nor the discount for it', () => {
    expect(hyper('9 اكستريم 6 ماكس و 3 فل هايبر', '51%')).toBeUndefined();
    expect(hyper('حساب', 'هايبر بوست 59%')).toBeUndefined();
  });
});

describe('matchesAccountFilter', () => {
  it('leaves out what does not mention the choice', () => {
    const filter = { ...NO_FILTER, os: 'android' as const };
    expect(matchesAccountFilter(item('5000 جوهرة للاندرويد'), filter)).toBe(true);
    expect(matchesAccountFilter(item('5 اكستريمات'), filter)).toBe(false);
  });

  it('checks tiers, minimums, price and stock', () => {
    const twelve = item('12 اكستريم', { is_out_of_stock: true });
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, tier: '11-20' })).toBe(true);
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, tier: '1-10' })).toBe(false);
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, min: { gems: 2000 } })).toBe(false);
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, priceFrom: '80', priceTo: '80' })).toBe(true);
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, priceFrom: '81' })).toBe(false);
    expect(matchesAccountFilter(twelve, { ...NO_FILTER, available: true })).toBe(false);
  });
});

describe('chips', () => {
  it('names each choice and takes it back', () => {
    let filter = { ...NO_FILTER, os: 'ios' as const, min: { gems: 4000 }, priceTo: '90' };
    const chips = describeAccountFilter(filter, (key) => key);
    expect(chips.map((chip) => chip.ref.key)).toEqual(['os', 'gems', 'price']);
    for (const chip of chips) filter = withoutChoice(filter, chip.ref.key) as typeof filter;
    expect(isFiltering(filter)).toBe(false);
  });
});
