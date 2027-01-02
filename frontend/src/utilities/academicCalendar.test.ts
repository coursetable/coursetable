import { describe, expect, it } from 'vitest';
import { toSeasonCalendar } from './academicCalendar';
import type { AcademicCalendarEventType } from '../queries/graphql-types';

function event(
  type: AcademicCalendarEventType,
  start: string,
  end = start,
  transferDay: number | null = null,
) {
  return {
    event_type: type,
    start_date: start,
    end_date: end,
    transfer_day: transferDay,
  };
}

describe('toSeasonCalendar', () => {
  it('collects class dates, breaks, and transfers', () => {
    expect(
      toSeasonCalendar([
        event('mlk_day', '2027-01-18'),
        event('classes', '2027-01-19', '2027-04-30'),
        event('transfer', '2027-01-29', '2027-01-29', 1),
        event('spring_recess', '2027-03-06', '2027-03-21'),
      ]),
    ).toEqual({
      start: '2027-01-19',
      end: '2027-04-30',
      breaks: [
        { start: '2027-01-18', end: '2027-01-18' },
        { start: '2027-03-06', end: '2027-03-21' },
      ],
      transfers: [{ date: '2027-01-29', day: 1 }],
    });
  });

  it('has the finals period once it is published', () => {
    const classes = event('classes', '2027-01-19', '2027-04-30');
    expect(toSeasonCalendar([classes])?.finals).toBeUndefined();
    expect(
      toSeasonCalendar([
        classes,
        event('final_exams', '2027-05-05', '2027-05-12'),
      ])?.finals,
    ).toEqual({ start: '2027-05-05', end: '2027-05-12' });
  });

  it('does not treat reading period and finals as breaks', () => {
    expect(
      toSeasonCalendar([
        event('classes', '2027-01-19', '2027-04-30'),
        event('reading_period', '2027-04-30', '2027-05-09'),
        event('final_exams', '2027-05-05', '2027-05-12'),
      ])?.breaks,
    ).toEqual([]);
  });

  it('is undefined when class dates are unknown', () => {
    expect(toSeasonCalendar([])).toBeUndefined();
    expect(toSeasonCalendar([event('mlk_day', '2027-01-18')])).toBeUndefined();
  });
});
