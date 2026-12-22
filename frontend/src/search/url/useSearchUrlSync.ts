import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import type { PendingUrlHydration } from './useSearchUrlHydration';
import { useStore } from '../../store';
import { isEqual } from '../../utilities/common';
import { saveCatalogSearch } from '../../utilities/navigation';
import { buildCatalogSearchParams } from '../../utilities/params';
import { defaultFilters } from '../searchConstants';
import type { Filters } from '../searchTypes';

function hasAppliedHydration(
  searchFilters: Filters,
  updates: Partial<Filters>,
) {
  return (Object.keys(updates) as (keyof Filters)[]).every((key) => {
    const value = updates[key];
    return value === undefined || isEqual(searchFilters[key], value);
  });
}

export function useSearchUrlSync(
  pendingHydrationRef: React.RefObject<PendingUrlHydration | null>,
  clearPendingHydration: () => void,
) {
  const location = useLocation();
  const [, setSearchParams] = useSearchParams();
  const searchFilters = useStore((s) => s.searchFilters);

  useEffect(() => {
    if (location.pathname !== '/catalog') return;
    const pendingHydration = pendingHydrationRef.current;
    if (
      pendingHydration?.search === location.search &&
      !hasAppliedHydration(searchFilters, pendingHydration.updates)
    )
      return;
    if (pendingHydration?.search === location.search) clearPendingHydration();

    const searchParams = new URLSearchParams(location.search);
    const nextParams = buildCatalogSearchParams(
      searchFilters,
      defaultFilters,
      searchParams,
    );
    if (nextParams.toString() === searchParams.toString()) return;

    saveCatalogSearch(nextParams);
    setSearchParams(nextParams);
  }, [
    location.pathname,
    location.search,
    clearPendingHydration,
    pendingHydrationRef,
    searchFilters,
    setSearchParams,
  ]);
}
