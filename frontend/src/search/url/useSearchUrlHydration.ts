import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import { isEqual } from '../../utilities/common';
import { getFilterFromParams } from '../../utilities/params';
import { defaultFilters, SEARCH_FILTER_KEYS } from '../searchConstants';
import type { Filters } from '../searchTypes';

export type PendingUrlHydration = {
  search: string;
  updates: Partial<Filters>;
};

export function useSearchUrlHydration() {
  const location = useLocation();
  const patchSearchFilters = useStore((s) => s.patchSearchFilters);
  const pendingHydrationRef = useRef<PendingUrlHydration | null>(null);
  const clearPendingHydration = useCallback(() => {
    pendingHydrationRef.current = null;
  }, []);

  useLayoutEffect(() => {
    if (location.pathname !== '/catalog') return;
    const { searchFilters } = useStore.getState();
    const searchParams = new URLSearchParams(location.search);
    const updates = SEARCH_FILTER_KEYS.reduce<Partial<Filters>>((acc, key) => {
      const urlValue = searchParams.get(key);
      if (urlValue === null && key === 'selectSeasons') return acc;
      try {
        const next =
          urlValue === null
            ? defaultFilters[key]
            : getFilterFromParams(key, urlValue, defaultFilters[key]);
        if (isEqual(searchFilters[key], next)) return acc;
        return { ...acc, [key]: next };
      } catch {
        return acc;
      }
    }, {});
    if (Object.keys(updates).length > 0) {
      pendingHydrationRef.current = {
        search: location.search,
        updates,
      };
      patchSearchFilters(updates);
    } else {
      pendingHydrationRef.current = null;
    }
  }, [location.pathname, location.search, patchSearchFilters]);

  return { clearPendingHydration, pendingHydrationRef };
}
