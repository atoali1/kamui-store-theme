import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { product, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { dispatchProductsFetched } from '../../../lib/productsFetched';
import {
  isFiltering,
  matchesAccountFilter,
  MINIMUM_KEYS,
  NO_FILTER,
  readAccountFacts,
  type AccountFilter,
} from './accountFilter';

/** Enough for every section of the store, and an end if a list never finishes. */
const MAX_PAGES = 12;
const NONE: Product[] = [];

/** The pages after the first one, as Salla has no filter for what the accounts hold. */
async function loadRest(
  source: ProductListLoaderData['source'],
  sort: string,
  first: string | null
): Promise<Product[]> {
  const items: Product[] = [];
  let next = first;
  for (let turn = 0; next && turn < MAX_PAGES; turn += 1) {
    const { cursor, page } = parseNextPageToken(next);
    const result = await product.list({
      source: source.type,
      sourceValue: source.value,
      ...(cursor && { cursor }),
      ...(page !== undefined && { page }),
      sort,
    });
    dispatchProductsFetched(result, source);
    items.push(...result.items);
    next = result.next ?? null;
  }
  return items;
}

/**
 * The Kamui filter of a product list. Nothing is requested until the visitor filters; then the
 * rest of the list is loaded once and filtered in the browser. The choices last as long as the
 * tab, so coming back from a product finds them again.
 */
export function useAccountFilter({
  enabled,
  source,
  sort,
  products,
  next,
}: {
  enabled: boolean;
  source: ProductListLoaderData['source'];
  sort: string;
  products: Product[];
  next: string | null | undefined;
}) {
  const storageKey = `kamui-filter:${source.type}:${source.value ?? ''}`;
  const [state, setState] = useState({ key: storageKey, filter: NO_FILTER });
  const filter = enabled && state.key === storageKey ? state.filter : NO_FILTER;

  useEffect(() => {
    let stored = NO_FILTER;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved) stored = { ...NO_FILTER, ...JSON.parse(saved) };
    } catch {
      /* private mode */
    }
    setState({ key: storageKey, filter: stored });
  }, [storageKey]);

  const setFilter = useCallback(
    (value: AccountFilter) => {
      setState({ key: storageKey, filter: value });
      try {
        if (isFiltering(value)) window.sessionStorage.setItem(storageKey, JSON.stringify(value));
        else window.sessionStorage.removeItem(storageKey);
      } catch {
        /* private mode */
      }
    },
    [storageKey]
  );

  const active = isFiltering(filter);
  const rest = useQuery({
    queryKey: ['kamui-listing-rest', source.type, source.value, sort, next],
    queryFn: () => loadRest(source, sort, next ?? null),
    enabled: active && !!next,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const more = rest.data ?? NONE;
  const all = useMemo(() => {
    const known = new Set(products.map((item) => item.id));
    return [...products, ...more.filter((item) => !known.has(item.id))];
  }, [products, more]);
  const items = useMemo(
    () => (active ? all.filter((item) => matchesAccountFilter(item, filter)) : NONE),
    [active, all, filter]
  );
  /** The amounts at least one product of the list mentions. */
  const known = useMemo(() => {
    const facts = all.map(readAccountFacts);
    return new Set(MINIMUM_KEYS.filter((key) => facts.some((fact) => fact[key])));
  }, [all]);

  return {
    filter,
    setFilter,
    active,
    items,
    known,
    isLoading: active && !!next && rest.isFetching,
    isError: active && !!next && rest.isError && !rest.isFetching,
    retry: () => void rest.refetch(),
  };
}
