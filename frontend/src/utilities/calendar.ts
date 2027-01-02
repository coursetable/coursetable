import { DateLocalizer, type DateLocalizerSpec } from 'react-big-calendar';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import type { SeasonCalendar } from './academicCalendar';
import { weekdays } from './constants';
import { toRangeTime, toSeasonString } from './course';
import type { PersonalBlock } from './personalBlock';
import type { CatalogListing } from '../queries/api/catalog';
import type { Season } from '../queries/graphql-types';
import type { WorksheetCourse } from '../slices/WorksheetSlice';

/**
 * The string never has the time zone offset, but it should always be Eastern
 * time.
 */
function isoString(date: Date | string, time?: string) {
  // Avoid mutations. Note that (input) date-only strings are parsed as UTC
  const d = new Date(date);
  if (time) {
    const [hourString, minuteString] = time.split(':') as [string, string];
    const hour = parseInt(hourString, 10);
    const minute = parseInt(minuteString, 10);
    d.setUTCHours(hour);
    d.setUTCMinutes(minute);
  }
  return d.toISOString().substring(0, 'YYYY-MM-DDTHH:mm:ss'.length);
}

/**
 * For example, it finds the first Tuesday/Thursday after the semester starts,
 * whichever is earlier. If semester also starts on Tuesday, it returns the
 * same Tuesday.
 *
 * @param reference A day that is less than a week ago away from the date in
 * question.
 * @param days Day of the week, 1–5. Will return the day in the list that leads
 * to the earliest date.
 * @returns The date in question.
 */
function firstDaySince(reference: string, days: number[]) {
  const referenceDate = new Date(reference);
  const offsets = days.map(
    (day) => (((day - referenceDate.getUTCDay()) % 7) + 7) % 7, // Positive offset (0–6)
  );
  const offset = Math.min(...offsets);
  referenceDate.setUTCDate(referenceDate.getUTCDate() + offset);
  return referenceDate;
}

/** Whether `date` is between the first and last day of classes. */
export function isInSession(calendar: SeasonCalendar, date: Date) {
  // Without a time zone, date-time strings are parsed as local time
  const start = new Date(`${calendar.start}T00:00:00`);
  const end = new Date(`${calendar.end}T00:00:00`);
  end.setDate(end.getDate() + 1);
  return date >= start && date < end;
}

const dayToCode: { [key: number]: string } = {
  0: 'SU',
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
};

function datesInBreak(
  breaks: SeasonCalendar['breaks'],
  days: number[],
  time: string,
) {
  return breaks.flatMap((b) => {
    const end = new Date(b.end).getTime();
    const dates: string[] = [];
    for (
      const date = new Date(b.start);
      date.getTime() <= end;
      date.setUTCDate(date.getUTCDate() + 1)
    )
      if (days.includes(date.getUTCDay())) dates.push(isoString(date, time));
    return dates;
  });
}

/**
 * On a transfer date, classes of another weekday replace the usual ones. A
 * class that meets on both weekdays is unaffected: it meets as usual.
 */
function transferDates(
  transfers: SeasonCalendar['transfers'],
  days: number[],
  time: string,
) {
  const added: string[] = [];
  const removed: string[] = [];
  for (const { date, day } of transfers) {
    const meetsUsually = days.includes(new Date(date).getUTCDay());
    const meetsInstead = days.includes(day);
    if (meetsInstead && !meetsUsually) added.push(isoString(date, time));
    if (meetsUsually && !meetsInstead) removed.push(isoString(date, time));
  }
  return { added, removed };
}

/**
 * A usage-agnostic representation of a calendar event. It will be converted to
 * a usable format by one of the `to*Event` functions.
 */
type CalendarEvent = {
  summary: string;
  start: string;
  end: string;
  recurrence: string[];
  description: string;
  location: string;
  color: string;
  listing: CatalogListing;
  days: number[];
};

function toGCalEvent({
  summary,
  start,
  end,
  recurrence,
  description,
  location,
}: CalendarEvent): GCalEvent {
  return {
    id: `coursetable${uuidv4().replace(/-/gu, '')}`,
    summary,
    start: {
      dateTime: start,
      timeZone: 'America/New_York',
    },
    end: {
      dateTime: end,
      timeZone: 'America/New_York',
    },
    recurrence,
    description,
    location,
  };
}

function toICSEvent({
  summary,
  start,
  end,
  recurrence,
  description,
  location,
}: CalendarEvent): ICSEvent {
  return `BEGIN:VEVENT
DESCRIPTION:${
    // ICS uses **CRLF**
    description.replaceAll('\n', '\\r\\n')
  }
DTEND;TZID=America/New_York:${end.replace(/[:-]/gu, '')}
DTSTART;TZID=America/New_York:${start.replace(/[:-]/gu, '')}
LOCATION:${location}
${recurrence.join('\n')}
SUMMARY:${summary}
TRANSP:OPAQUE
END:VEVENT`;
}

function toRBCEvent({
  summary,
  start,
  end,
  location,
  color,
  listing,
  days,
}: CalendarEvent): CourseRBCEvent[] {
  // These are already LOCAL times because the time strings have no timezone!
  const firstStart = new Date(start);
  const firstEnd = new Date(end);
  // RBC requires all events to be within *the current* week
  const startTime = new Date();
  startTime.setHours(firstStart.getHours(), firstStart.getMinutes(), 0, 0);
  const endTime = new Date();
  endTime.setHours(firstEnd.getHours(), firstEnd.getMinutes(), 0, 0);
  return days.map((day) => {
    const startTimeCpy = new Date(startTime);
    startTimeCpy.setDate(startTimeCpy.getDate() - startTimeCpy.getDay() + day);
    const endTimeCpy = new Date(endTime);
    endTimeCpy.setDate(endTimeCpy.getDate() - endTimeCpy.getDay() + day);
    return {
      kind: 'course',
      title: summary,
      // No instructors for RBC
      description: listing.course.title,
      start: startTimeCpy,
      end: endTimeCpy,
      listing,
      color,
      location,
    };
  });
}

type GCalEvent = gapi.client.calendar.EventInput;
type ICSEvent = string;
export type CourseRBCEvent = {
  kind: 'course';
  title: string;
  description: string;
  start: Date;
  end: Date;
  listing: CatalogListing;
  color: string;
  location: string;
  walkBefore?: WalkBefore;
};

export type PersonalBlockRBCEvent = {
  kind: 'personal';
  title: string;
  start: Date;
  end: Date;
  block: PersonalBlock;
};

export type WorksheetRBCEvent = CourseRBCEvent | PersonalBlockRBCEvent;

export function hasPersonalBlockConflict(
  blocks: PersonalBlock[] = [],
  event: Pick<CourseRBCEvent, 'start' | 'end'>,
): boolean {
  const toRange = (date: Date) => date.getHours() * 12 + date.getMinutes() / 5;
  const start = toRange(event.start);
  const end = toRange(event.end);
  return blocks.some(
    (block) =>
      block.days.includes(event.start.getDay()) &&
      toRangeTime(block.start) <= end &&
      start <= toRangeTime(block.end),
  );
}

export function getPersonalBlockEvents(
  blocks: PersonalBlock[],
): PersonalBlockRBCEvent[] {
  return blocks.flatMap((block) =>
    [...new Set(block.days)].map((day) => {
      const start = new Date();
      start.setDate(start.getDate() - start.getDay() + day);
      const end = new Date(start);
      const [startHour, startMinute] = block.start.split(':');
      const [endHour, endMinute] = block.end.split(':');
      start.setHours(Number(startHour), Number(startMinute), 0, 0);
      end.setHours(Number(endHour), Number(endMinute), 0, 0);
      return {
        kind: 'personal',
        title: block.title,
        start,
        end,
        block,
      };
    }),
  );
}

export type WalkClassSummary = {
  courseCode: string;
  courseTitle: string;
  location: string;
  start: Date;
  end: Date;
  color: string;
};

export type WalkBefore = {
  minutes: number;
  gapMinutes: number;
  fromCode: string;
  toCode: string;
  fromClass: WalkClassSummary;
  toClass: WalkClassSummary;
};

export function getCalendarEvents(
  type: 'gcal',
  courses: WorksheetCourse[],
  viewedSeason: Season,
  seasonCalendar: SeasonCalendar,
): GCalEvent[];
export function getCalendarEvents(
  type: 'ics',
  courses: WorksheetCourse[],
  viewedSeason: Season,
  seasonCalendar: SeasonCalendar,
): ICSEvent[];
export function getCalendarEvents(
  type: 'rbc',
  courses: WorksheetCourse[],
  viewedSeason: Season,
): CourseRBCEvent[];
export function getCalendarEvents(
  type: 'gcal' | 'ics' | 'rbc',
  courses: WorksheetCourse[],
  viewedSeason: Season,
  // Irrelevant for rbc, because it always uses the current week
  seasonCalendar?: SeasonCalendar,
) {
  const seasonString = toSeasonString(viewedSeason);
  const visibleCourses = courses.filter((course) => !course.hidden);
  if (visibleCourses.length === 0) {
    if (type !== 'rbc') toast.error(`No courses in ${seasonString} to export!`);
    return [];
  }
  const toEvent =
    type === 'gcal' ? toGCalEvent : type === 'ics' ? toICSEvent : toRBCEvent;
  const events = visibleCourses.flatMap(({ listing: l, color }) => {
    const endRepeat = seasonCalendar
      ? isoString(seasonCalendar.end, '23:59').replace(/[:-]/gu, '')
      : // Irrelevant for rbc
        '';
    return l.course.course_meetings.flatMap<
      GCalEvent | ICSEvent | CourseRBCEvent
    >(
      ({
        days_of_week: daysOfWeek,
        start_time: startTime,
        end_time: endTime,
        location,
      }) => {
        const days = Object.values(weekdays).filter(
          (day) => daysOfWeek & (1 << day),
        );
        const firstMeetingDay = seasonCalendar
          ? firstDaySince(seasonCalendar.start, days)
          : // Irrelevant for rbc, because it always uses the current date
            new Date();
        const byDay = days.map((day) => dayToCode[day]).join(',');
        // Breaks and transfers are irrelevant for rbc
        const { added, removed } = transferDates(
          seasonCalendar?.transfers ?? [],
          days,
          startTime,
        );
        const exDate = [
          ...datesInBreak(seasonCalendar?.breaks ?? [], days, startTime),
          ...removed,
        ]
          .map((s) => s.replace(/[:-]/gu, ''))
          .join(',');
        const rDate = added.map((s) => s.replace(/[:-]/gu, '')).join(',');

        return toEvent({
          summary: l.course_code,
          start: isoString(firstMeetingDay, startTime),
          end: isoString(firstMeetingDay, endTime),
          recurrence: [
            `RRULE:FREQ=WEEKLY;BYDAY=${byDay};UNTIL=${endRepeat}Z`,
            ...(exDate ? [`EXDATE;TZID=America/New_York:${exDate}`] : []),
            ...(rDate ? [`RDATE;TZID=America/New_York:${rDate}`] : []),
          ],
          description: `${l.course.title}\nInstructor: ${l.course.course_professors.map((p) => p.professor.name).join(', ')}`,
          location: location
            ? `${location.building.code}${location.room ? ` ${location.room}` : ''}`
            : '',
          color,
          listing: l,
          days,
        });
      },
    );
  });
  return events;
}

/**
 * A single calendar block for previewing a course (Ex. color picker preview).
 * Uses the course's first real meeting when it has one, otherwise a 9–10:15am
 * placeholder so courses without meeting times can still be previewed.
 */
export function getPreviewCalendarEvent(
  listing: CatalogListing,
  color: string,
  season: Season,
): CourseRBCEvent {
  // Hidden courses are skipped by getCalendarEvents, so force visible here
  const [event] = getCalendarEvents(
    'rbc',
    [{ crn: listing.crn, color, colorIndex: null, listing, hidden: false }],
    season,
  );
  if (event) return event;
  const start = new Date();
  start.setHours(9, 0, 0, 0);
  const end = new Date(start);
  end.setHours(10, 15);
  return {
    kind: 'course',
    title: listing.course_code,
    description: listing.course.title,
    start,
    end,
    listing,
    color,
    location: '',
  };
}

export function formatTime(a: Date) {
  const hours = a.getHours();
  const minutes = a.getMinutes();
  return `${((hours - 1) % 12) + 1}${
    minutes ? `:${minutes.toString().padStart(2, '0')}` : ''
  }${hours < 12 ? 'a' : 'p'}m`;
}

export const localizer = new DateLocalizer({
  firstOfWeek() {
    return 0;
  },
  format() {
    // Everything is already in formats
    return '';
  },
  formats: {
    dayFormat: (a) =>
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][a.getDay()]!,
    timeGutterFormat: (a) => formatTime(a),
    selectRangeFormat: ({ start, end }) =>
      `${formatTime(start)} – ${formatTime(end)}`,
    eventTimeRangeFormat: ({ start, end }) =>
      `${formatTime(start)} – ${formatTime(end)}`,
    eventTimeRangeStartFormat: ({ start }) => `${formatTime(start)} – `,
    eventTimeRangeEndFormat: ({ end }) => ` – ${formatTime(end)}`,
  },
} satisfies Pick<
  DateLocalizerSpec,
  'firstOfWeek' | 'format' | 'formats'
> as unknown as DateLocalizerSpec);
