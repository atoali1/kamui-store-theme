import { useQuery } from '@tanstack/react-query';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

const NONE: MenuItem[] = [];

/**
 * The links of Salla's footer menu ("important links"): none until they load, and none for a
 * store without that menu, so no heading or row stands over an empty list.
 */
export function useFooterMenu(enabled: boolean): MenuItem[] {
  const { locale } = useTranslation();
  const { data } = useQuery({
    queryKey: ['menus', 'footer', locale],
    queryFn: () => menu.footer(),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
  return (enabled && data) || NONE;
}
