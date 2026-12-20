import { expect, it } from 'vitest';
import type { CourseRBCEvent, PersonalBlockRBCEvent } from './calendar';
import {
  getCalendarDisplayEvents,
  getConflictWindows,
} from './calendarConflicts';

function meeting(
  crn: number,
  start: number,
  end: number,
  day = 7,
): CourseRBCEvent {
  return {
    kind: 'course',
    title: `Course ${crn}`,
    description: 'Seminar',
    start: new Date(2026, 11, day, 0, start),
    end: new Date(2026, 11, day, 0, end),
    listing: { crn } as CourseRBCEvent['listing'],
    color: '#123456',
    location: '',
  };
}

it('renders six simultaneous courses as one conflict', () => {
  const events = Array.from({ length: 6 }, (_, i) => meeting(i, 780, 840));
  const [conflict, ...otherEvents] = getCalendarDisplayEvents(events, null);
  expect(otherEvents).toEqual([]);
  expect(conflict).toMatchObject({
    kind: 'conflict',
    start: events[0]?.start,
    end: events[0]?.end,
    title: 'Schedule conflict, 6 courses',
    meetings: events,
  });
});

it('shows the two actual overlap windows in a chain of staggered meetings', () => {
  const first = meeting(1, 780, 810);
  const middle = meeting(2, 795, 855);
  const last = meeting(3, 840, 870);
  const [conflict] = getCalendarDisplayEvents([last, first, middle], null);
  expect(conflict?.kind).toBe('conflict');
  if (conflict?.kind !== 'conflict') throw new Error('Expected a conflict');
  expect(getConflictWindows(conflict.meetings)).toEqual([
    { start: middle.start, end: first.end, meetings: [first, middle] },
    { start: last.start, end: middle.end, meetings: [middle, last] },
  ]);
});

it('leaves touching meetings and meetings on different days separate', () => {
  const events = [
    meeting(1, 780, 810),
    meeting(2, 810, 840),
    meeting(3, 780, 840, 8),
  ];
  expect(getCalendarDisplayEvents(events, null)).toEqual(events);
});

it('excludes a hidden hover preview from the conflict count and membership', () => {
  const first = meeting(1, 780, 840);
  const second = meeting(2, 780, 840);
  const hiddenPreview = meeting(3, 780, 840);
  const events = [first, second, hiddenPreview];
  expect(getCalendarDisplayEvents(events, hiddenPreview.listing.crn)).toEqual([
    hiddenPreview,
    expect.objectContaining({
      kind: 'conflict',
      title: 'Schedule conflict, 2 courses',
      meetings: [first, second],
    }),
  ]);
  expect(
    getCalendarDisplayEvents([first, hiddenPreview], hiddenPreview.listing.crn),
  ).toEqual([hiddenPreview, first]);
});

it('does not count two meetings of the same course as a course conflict', () => {
  const events = [meeting(1, 780, 840), meeting(1, 795, 815)];
  expect(getCalendarDisplayEvents(events, null)).toEqual(events);
});

it('leaves a zero-length meeting visible without making it part of a conflict', () => {
  const first = meeting(1, 780, 840);
  const second = meeting(2, 810, 870);
  const zeroLength = meeting(3, 800, 800);
  expect(getCalendarDisplayEvents([first, zeroLength, second], null)).toEqual([
    zeroLength,
    expect.objectContaining({
      kind: 'conflict',
      title: 'Schedule conflict, 2 courses',
      meetings: [first, second],
    }),
  ]);
});

function commitment(
  title: string,
  startMinutes: number,
  endMinutes: number,
  day = 7,
): PersonalBlockRBCEvent {
  const start = new Date(2026, 11, day, 0, startMinutes);
  const end = new Date(2026, 11, day, 0, endMinutes);
  const formatTime = (date: Date) =>
    `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  return {
    kind: 'personal',
    title,
    start,
    end,
    block: {
      id: title,
      title,
      days: [start.getDay()],
      start: formatTime(start),
      end: formatTime(end),
    },
  };
}

it('stacks commitments with courses and reports the actual mixed overlap windows', () => {
  const work = commitment('Work shift', 780, 840);
  const overlap = meeting(1, 810, 870);
  const practice = commitment('Practice', 855, 900);
  const adjacent = meeting(2, 750, 780);
  const otherDay = meeting(3, 780, 840, 8);
  const preview = meeting(4, 780, 840);

  const [previewEvent, before, conflict, nextDay] = getCalendarDisplayEvents(
    [work, overlap, practice, adjacent, otherDay, preview],
    preview.listing.crn,
  );

  expect([previewEvent, before, nextDay]).toEqual([
    preview,
    adjacent,
    otherDay,
  ]);
  expect(conflict).toMatchObject({
    kind: 'conflict',
    title: 'Schedule conflict, 3 events',
    meetings: [work, overlap, practice],
    start: work.start,
    end: practice.end,
  });
  if (conflict?.kind !== 'conflict') throw new Error('Expected a conflict');
  expect(getConflictWindows(conflict.meetings)).toEqual([
    { start: overlap.start, end: work.end, meetings: [work, overlap] },
    { start: practice.start, end: overlap.end, meetings: [overlap, practice] },
  ]);
});

it('stacks overlapping commitments and leaves a back-to-back commitment separate', () => {
  const work = commitment('Work shift', 780, 840);
  const practice = commitment('Practice', 810, 870);
  const dinner = commitment('Dinner', 870, 900);
  expect(getCalendarDisplayEvents([work, practice, dinner], null)).toEqual([
    expect.objectContaining({
      kind: 'conflict',
      title: 'Schedule conflict, 2 events',
      meetings: [work, practice],
    }),
    dinner,
  ]);
});
