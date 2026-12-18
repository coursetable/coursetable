import { describe, expect, it } from 'vitest';
import { isSeasonInSession } from './calendar';
import type { Season } from '../queries/graphql-types';

describe('isSeasonInSession', () => {
  const fall = '202603' as Season;

  it('includes the first and last day of classes', () => {
    expect(isSeasonInSession(fall, new Date(2026, 8, 2, 0, 0))).toBe(true);
    expect(isSeasonInSession(fall, new Date(2026, 11, 11, 23, 59))).toBe(true);
  });

  it('excludes dates outside the semester', () => {
    expect(isSeasonInSession(fall, new Date(2026, 8, 1, 23, 59))).toBe(false);
    expect(isSeasonInSession(fall, new Date(2026, 11, 12))).toBe(false);
  });

  it('is false for seasons without a calendar', () => {
    expect(isSeasonInSession('202602' as Season, new Date())).toBe(false);
  });
});
