import { describe, expect, it } from 'vitest';
import type { SeasonCalendar } from './academicCalendar';
import { getCalendarEvents, isInSession } from './calendar';
import type { Season } from '../queries/graphql-types';
import type { WorksheetCourse } from '../slices/WorksheetSlice';

const spring: SeasonCalendar = {
  start: '2027-01-19',
  end: '2027-04-30',
  breaks: [
    { start: '2027-01-18', end: '2027-01-18' },
    { start: '2027-03-06', end: '2027-03-21' },
  ],
  transfers: [{ date: '2027-01-29', day: 1 }],
};

describe('isInSession', () => {
  it('includes the first and last day of classes', () => {
    expect(isInSession(spring, new Date(2027, 0, 19, 0, 0))).toBe(true);
    expect(isInSession(spring, new Date(2027, 3, 30, 23, 59))).toBe(true);
  });

  it('excludes dates outside the semester', () => {
    expect(isInSession(spring, new Date(2027, 0, 18, 23, 59))).toBe(false);
    expect(isInSession(spring, new Date(2027, 4, 1))).toBe(false);
  });
});

describe('getCalendarEvents', () => {
  // `days` is a bitmask where Sunday is the lowest bit
  function exportCourse(days: number, seasonCalendar: SeasonCalendar) {
    const course = {
      crn: 1,
      color: '#000000',
      colorIndex: null,
      hidden: false,
      listing: {
        course_code: 'TEST 1000',
        course: {
          title: 'Test',
          course_professors: [],
          course_meetings: [
            {
              days_of_week: days,
              start_time: '09:00',
              end_time: '10:15',
              location: null,
            },
          ],
        },
      },
    } as unknown as WorksheetCourse;
    return getCalendarEvents(
      'gcal',
      [course],
      '202701' as Season,
      seasonCalendar,
    );
  }

  it('skips breaks and adds transfer days', () => {
    const [event] = exportCourse(1 << 1, spring);
    // Classes start on a Tuesday, so the first Monday is a week later
    expect(event!.start.dateTime).toBe('2027-01-25T09:00:00');
    expect(event!.recurrence).toEqual([
      'RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20270430T235900Z',
      'EXDATE;TZID=America/New_York:20270118T090000,20270308T090000,20270315T090000',
      'RDATE;TZID=America/New_York:20270129T090000',
    ]);
  });

  it('removes the usual classes on transfer days', () => {
    const [event] = exportCourse(1 << 5, { ...spring, breaks: [] });
    expect(event!.recurrence).toEqual([
      'RRULE:FREQ=WEEKLY;BYDAY=FR;UNTIL=20270430T235900Z',
      'EXDATE;TZID=America/New_York:20270129T090000',
    ]);
  });

  it('keeps classes that meet on both weekdays of a transfer', () => {
    const [event] = exportCourse((1 << 1) | (1 << 5), {
      ...spring,
      breaks: [],
    });
    expect(event!.recurrence).toEqual([
      'RRULE:FREQ=WEEKLY;BYDAY=MO,FR;UNTIL=20270430T235900Z',
    ]);
  });

  it('omits exceptions that do not apply to the course', () => {
    const [event] = exportCourse(1 << 2, { ...spring, breaks: [] });
    expect(event!.recurrence).toEqual([
      'RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270430T235900Z',
    ]);
  });
});
