import {
  courseMeetingKey,
  type CourseRBCEvent,
  type WorksheetRBCEvent,
} from './calendar';

type Meeting = Pick<CourseRBCEvent, 'start' | 'end'>;

type MeetingGroup<T> = Meeting & { meetings: T[] };

export function groupOverlappingMeetings<T extends Meeting>(events: T[]) {
  const sorted = events.toSorted(
    (a, b) =>
      a.start.getTime() - b.start.getTime() ||
      a.end.getTime() - b.end.getTime(),
  );
  const groups: MeetingGroup<T>[] = [];

  let group: MeetingGroup<T> | undefined = undefined;

  for (const event of sorted) {
    if (group && event.start < group.end) {
      group.meetings.push(event);
      if (event.end > group.end) group.end = event.end;
    } else {
      group = { start: event.start, end: event.end, meetings: [event] };
      groups.push(group);
    }
  }

  return groups;
}

function scheduleItemKey(event: WorksheetRBCEvent) {
  return event.kind === 'personal'
    ? `commitment-${event.block.id}`
    : `course-${event.listing.crn}`;
}

export function scheduleMeetingKey(event: WorksheetRBCEvent) {
  return event.kind === 'personal'
    ? `${scheduleItemKey(event)}-${event.start.getTime()}-${event.end.getTime()}`
    : courseMeetingKey(event);
}

export function getConflictWindows(meetings: WorksheetRBCEvent[]) {
  const boundaries = [
    ...new Set(
      meetings.flatMap(({ start, end }) => [start.getTime(), end.getTime()]),
    ),
  ].sort((a, b) => a - b);

  return boundaries.slice(1).flatMap((end, index) => {
    const start = boundaries[index]!;
    const active = meetings.filter(
      (meeting) =>
        meeting.start.getTime() < end && meeting.end.getTime() > start,
    );
    if (new Set(active.map(scheduleItemKey)).size < 2) return [];
    return [{ start: new Date(start), end: new Date(end), meetings: active }];
  });
}

export type CalendarConflict = Meeting & {
  kind: 'conflict';
  id: string;
  title: string;
  meetings: WorksheetRBCEvent[];
};

export type CalendarDisplayEvent = WorksheetRBCEvent | CalendarConflict;

export function getCalendarDisplayEvents(
  events: WorksheetRBCEvent[],
  previewCrn: CourseRBCEvent['listing']['crn'] | null,
): CalendarDisplayEvent[] {
  const scheduledEvents: WorksheetRBCEvent[] = [];
  const displayEvents: CalendarDisplayEvent[] = [];
  for (const event of events) {
    if (
      (event.kind === 'course' && event.listing.crn === previewCrn) ||
      event.end <= event.start
    )
      displayEvents.push(event);
    else scheduledEvents.push(event);
  }

  for (const group of groupOverlappingMeetings(scheduledEvents)) {
    const itemCount = new Set(group.meetings.map(scheduleItemKey)).size;
    if (itemCount < 2) {
      displayEvents.push(...group.meetings);
      continue;
    }
    displayEvents.push({
      ...group,
      kind: 'conflict',
      id: group.meetings.map(scheduleMeetingKey).sort().join(':'),
      title: `Schedule conflict, ${itemCount} ${group.meetings.every((event) => event.kind === 'course') ? 'courses' : 'events'}`,
    });
  }
  return displayEvents;
}
