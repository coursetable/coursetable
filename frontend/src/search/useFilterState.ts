import { useMemo, type SetStateAction } from 'react';
import { defaultFilters, emptyFilters } from './searchConstants';
import type { FilterHandle, Filters } from './searchTypes';
import { useStore } from '../store';
import { isEqual } from '../utilities/common';

export function useFilterState<K extends keyof Filters>(
  key: K,
): FilterHandle<K> {
  const value = useStore((s) => s.searchFilters[key]);
  const setSearchFilter = useStore((s) => s.setSearchFilter);

  return useMemo(
    () => ({
      value,
      set(v: SetStateAction<Filters[K]>) {
        setSearchFilter(key, v);
      },
      isDefault: isEqual(value, defaultFilters[key]),
      isNonEmpty: !isEqual(value, emptyFilters[key]),
      resetToDefault() {
        setSearchFilter(key, defaultFilters[key]);
      },
      resetToEmpty() {
        setSearchFilter(key, emptyFilters[key]);
      },
    }),
    [value, key, setSearchFilter],
  );
}
