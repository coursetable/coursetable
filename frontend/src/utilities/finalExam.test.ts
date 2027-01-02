import { describe, expect, it } from 'vitest';
import {
  formatFinalExam,
  getFinalExams,
  getFinalsDays,
  hasWeekendFinals,
  isInFinals,
  parseFinalExam,
} from './finalExam';
import type { Season } from '../queries/graphql-types';
import type { WorksheetCourse } from '../slices/WorksheetSlice';

const finals = { start: '2026-12-15', end: '2026-12-22' };

function course(code: string, finalExam: string | null, hidden = false) {
  return {
    crn: 1,
    color: '#ffffff',
    hidden,
    listing: {
      course_code: code,
      course: { title: code, final_exam: finalExam },
    },
  } as unknown as WorksheetCourse;
}

describe('parseFinalExam', () => {
  it.each([
    ['Tuesday, December 15, 2026 at 9am', new Date(2026, 11, 15, 9)],
    ['Wednesday, May 5, 2027 at 7pm', new Date(2027, 4, 5, 19)],
    ['Wednesday, May 5, 2027 at 12pm', new Date(2027, 4, 5, 12)],
    ['Wednesday, May 5, 2027 at 2:30pm', new Date(2027, 4, 5, 14, 30)],
  ])('parses %s', (text, expected) => {
    expect(parseFinalExam(text)).toEqual(expected);
  });

  it.each([null, '', 'HTBA', 'No regular final examination', 'Smarch 3'])(
    'is undefined for %s',
    (text) => {
      expect(parseFinalExam(text)).toBeUndefined();
    },
  );
});

describe('formatFinalExam', () => {
  it.each([
    ['Tuesday, December 15, 2026 at 2pm', 'Tue, Dec 15 at 2pm'],
    ['Wednesday, May 5, 2027 at 2:30pm', 'Wed, May 5 at 2:30pm'],
    ['No regular final examination', 'No final exam'],
    ['HTBA', 'Exam not announced'],
    [null, 'Exam not announced'],
  ])('formats %s', (text, expected) => {
    expect(formatFinalExam(text)).toBe(expected);
  });
});

describe('getFinalExams', () => {
  it('separates exams, unannounced times, and courses without exams', () => {
    const { events, unannounced, noExam } = getFinalExams([
      course('A', 'Tuesday, December 15, 2026 at 9am'),
      course('B', 'HTBA'),
      course('C', null),
      course('D', 'No regular final examination'),
      course('E', 'Tuesday, December 15, 2026 at 9am', true),
    ]);
    expect(events.map((e) => e.title)).toEqual(['A']);
    expect(events[0]!.start).toEqual(new Date(2026, 11, 15, 9));
    expect(events[0]!.end).toEqual(new Date(2026, 11, 15, 12));
    expect(unannounced.map((c) => c.listing.course_code)).toEqual(['B', 'C']);
    expect(noExam.map((c) => c.listing.course_code)).toEqual(['D']);
  });
});

describe('getFinalsDays', () => {
  it('covers the full weeks of the finals period', () => {
    const days = getFinalsDays(finals, []);
    expect(days).toHaveLength(14);
    expect(days[0]).toEqual(new Date(2026, 11, 13));
    expect(days.at(-1)).toEqual(new Date(2026, 11, 26));
  });

  it('extends to exams outside the finals period', () => {
    const days = getFinalsDays(finals, [new Date(2026, 11, 11, 14)]);
    expect(days).toHaveLength(21);
    expect(days[0]).toEqual(new Date(2026, 11, 6));
  });

  it('uses the exams when the finals period is unknown', () => {
    const days = getFinalsDays(undefined, [new Date(2026, 11, 19, 19)]);
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual(new Date(2026, 11, 13));
  });

  it('is empty when nothing is known', () => {
    expect(getFinalsDays(undefined, [])).toEqual([]);
  });
});

describe('hasWeekendFinals', () => {
  it.each([
    ['202403', true],
    ['202501', true],
    ['202503', false],
    ['202701', false],
  ])('%s: %s', (season, expected) => {
    expect(hasWeekendFinals(season as Season)).toBe(expected);
  });
});

describe('isInFinals', () => {
  it('includes the first and last day', () => {
    expect(isInFinals(finals, new Date(2026, 11, 14))).toBe(false);
    expect(isInFinals(finals, new Date(2026, 11, 15))).toBe(true);
    expect(isInFinals(finals, new Date(2026, 11, 22))).toBe(true);
    expect(isInFinals(finals, new Date(2026, 11, 23))).toBe(false);
  });
});
