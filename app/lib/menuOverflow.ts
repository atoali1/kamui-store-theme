import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';

/**
 * Drop items with no title (the API returns e.g. the `brands` link as
 * `title: null`), recursively, so menus only ever see renderable rows.
 */
export const pruneUntitled = (items: MenuItem[]): MenuItem[] =>
  items
    .filter((item) => item.title != null && item.title !== '')
    .map((item) =>
      item.children?.length ? { ...item, children: pruneUntitled(item.children) } : item
    );
