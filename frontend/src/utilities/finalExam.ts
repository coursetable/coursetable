import type { SeasonCalendar } from './academicCalendar';
import { formatTime, type CourseRBCEvent } from './calendar';
import type { Season } from '../queries/graphql-types';
import type { WorksheetCourse } from '../slices/WorksheetSlice';

const NO_EXAM = 'No regular final examination';

// Only the start is published, so every exam is assumed to be this long
const EXAM_HOURS = 3;

// Fall 2025. Before it, exams were also on weekends (except in fall 2020)
const FIRST_SEASON_WITHOUT_WEEKENDS = '202503';

// Ex. "Tuesday, December 15, 2026 at 2pm"
const EXAM_PATTERN =
  /^\w+, (?<month>\w+) (?<day>\d{1,2}), (?<year>\d{4}) at (?<hour>\d{1,2})(?::(?<minute>\d{2}))?(?<meridiem>am|pm)$/u;

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** The start of the exam, or why there isn't one. */
type FinalExam = Date | 'none' | 'unannounced';

/**
 * @param text `final_exam` of a course.
 * @returns Dates have Eastern time as if it were local time (like all calendar
 * events).
 */
export function parseFinalExam(text: string | null): FinalExam {
  if (text === NO_EXAM) return 'none';
  const groups = text ? EXAM_PATTERN.exec(text)?.groups : undefined;
  if (!groups) return 'unannounced';

  const month = months.indexOf(groups.month!);
  if (month === -1) return 'unannounced';

  const hour = (Number(groups.hour) % 12) + (groups.meridiem === 'pm' ? 12 : 0);

  return new Date(
    Number(groups.year),
    month,
    Number(groups.day),
    hour,
    Number(groups.minute ?? 0),
  );
}

/** @returns Ex. "Tue, Dec 15 at 2pm" */
export function formatFinalExam(exam: FinalExam): string {
  if (exam === 'none') return 'No final exam';
  if (exam === 'unannounced') return 'Exam not announced';
  const date = exam.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return `${date} at ${formatTime(exam)}`;
}

/** @returns Events for the visible courses that have an exam time. */
export function getFinalExams(courses: WorksheetCourse[]): CourseRBCEvent[] {
  const events: CourseRBCEvent[] = [];

  for (const course of courses) {
    if (course.hidden) continue;
    const { listing, color } = course;
    const start = parseFinalExam(listing.course.final_exam);

    if (start instanceof Date) {
      const end = new Date(start);
      end.setHours(end.getHours() + EXAM_HOURS);
      events.push({
        kind: 'course',
        title: listing.course_code,
        description: listing.course.title,
        start,
        end,
        listing,
        color,
        location: '',
      });
    }
  }
  return events;
}

/**
 * @returns Every day of the weeks that have the finals
 * period or any of the exams. Empty if there are neither.
 */
export function getFinalsDays(
  finals: SeasonCalendar['finals'],
  exams: Date[],
): Date[] {
  const dates = [...exams];
  if (finals) {
    // Without a time zone, date-time strings are parsed as local time
    dates.push(
      new Date(`${finals.start}T00:00:00`),
      new Date(`${finals.end}T00:00:00`),
    );
  }

  if (dates.length === 0) return [];

  const times = dates.map((date) => date.getTime());
  const day = new Date(Math.min(...times));
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - day.getDay());
  const last = Math.max(...times);
  const days: Date[] = [];

  while (day.getTime() <= last || days.length % 7 !== 0) {
    days.push(new Date(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}

export function hasWeekendFinals(season: Season) {
  return season < FIRST_SEASON_WITHOUT_WEEKENDS;
}

export function isInFinals(
  finals: NonNullable<SeasonCalendar['finals']>,
  day: Date,
) {
  return (
    day >= new Date(`${finals.start}T00:00:00`) &&
    day <= new Date(`${finals.end}T23:59:59`)
  );
}
