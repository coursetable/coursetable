import type { AcademicCalendarEventsQuery } from '../generated/graphql-types';
import type { AcademicCalendarEventType } from '../queries/graphql-types';

type AcademicCalendarEvent =
  AcademicCalendarEventsQuery['academic_calendar_events'][number];

/** ISO dates (YYYY-MM-DD), and ranges are inclusive */
export type SeasonCalendar = {
  start: string;
  end: string;
  /** `undefined` if not published */
  finals?: { start: string; end: string };
  breaks: { start: string; end: string }[];
  /** On `date`, classes that normally meet on `day` (1–5) are held instead. */
  transfers: { date: string; day: number }[];
};

// Event types where classes do NOT meet
const breakEventTypes = new Set<AcademicCalendarEventType>([
  'labor_day',
  'mlk_day',
  'october_recess',
  'november_recess',
  'spring_recess',
  'no_classes',
]);

/**
 * @param events All events of a single season.
 * @returns `undefined` if we don't know when classes start and end
 * (e.g. summer terms and when calendar isn't published yet)
 */
export function toSeasonCalendar(
  events: AcademicCalendarEvent[],
): SeasonCalendar | undefined {
  const classes = events.find((e) => e.event_type === 'classes');
  if (!classes) return undefined;

  const finals = events.find((e) => e.event_type === 'final_exams');

  return {
    start: classes.start_date,
    end: classes.end_date,
    finals: finals && { start: finals.start_date, end: finals.end_date },
    breaks: events
      .filter((e) => breakEventTypes.has(e.event_type))
      .map((e) => ({ start: e.start_date, end: e.end_date })),
    transfers: events.flatMap((e) =>
      e.event_type === 'transfer' && e.transfer_day !== null
        ? [{ date: e.start_date, day: e.transfer_day }]
        : [],
    ),
  };
}
