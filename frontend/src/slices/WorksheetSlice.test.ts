import { describe, expect, it, vi } from 'vitest';

import { createWorksheetSlice } from './WorksheetSlice';
import type { Season } from '../queries/graphql-types';
import type { Store } from '../store';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('../store', () => ({ useStore: vi.fn() }));
vi.mock('../hooks/useFerry', () => ({ useWorksheetInfo: vi.fn() }));

const slice = createWorksheetSlice(
  vi.fn(),
  vi.fn(),
  {} as Parameters<typeof createWorksheetSlice>[2],
);

function seasonOf(patch: Partial<Store>) {
  const state = { ...slice, ...patch } as Store;
  return state.worksheetMemo.getWorksheetSeason(state);
}

describe('getWorksheetSeason', () => {
  const viewedSeason = '202701' as Season;

  it('is the viewed season for regular worksheets', () => {
    expect(seasonOf({ viewedSeason })).toBe('202701');
  });

  it('is the season of the exotic worksheet when one is open', () => {
    const exoticWorksheet = {
      data: { season: '202603' as Season, name: 'Shared', courses: [] },
      worksheets: new Map(),
    };
    expect(seasonOf({ viewedSeason, exoticWorksheet })).toBe('202603');
  });
});
