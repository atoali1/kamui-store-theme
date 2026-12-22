import { describe, it, expect } from 'vitest';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { pruneUntitled } from '../../app/lib/menuOverflow';

const item = (id: number, extra: Partial<MenuItem> = {}): MenuItem => ({
  id,
  title: `Item ${id}`,
  url: `/item-${id}`,
  ...extra,
});

describe('pruneUntitled', () => {
  it('drops items with no title, children included', () => {
    const pruned = pruneUntitled([
      item(1, { children: [item(11), item(12, { title: '' })] }),
      item(2, { title: null as unknown as string }),
    ]);
    expect(pruned.map((entry) => entry.id)).toEqual([1]);
    expect(pruned[0].children?.map((entry) => entry.id)).toEqual([11]);
  });
});
