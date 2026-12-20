import {
  cloneElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type SyntheticEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useShallow } from 'zustand/react/shallow';
import {
  CalendarConflictCard,
  CalendarConflictPicker,
  calendarConflictEventClassName,
} from './CalendarConflict';
import CalendarEvent, {
  CalendarEventLines,
  type WalkModalInteraction,
  useEventStyle,
} from './CalendarEvent';
import {
  ColorPickerModal,
  WorksheetMoveModal,
} from './WorksheetItemActionsButton';
import { useColorPickerPreview } from '../../slices/CalendarSlice';
import { useStore } from '../../store';
import {
  localizer,
  courseMeetingKey,
  formatCalendarEventTooltip,
  PERSONAL_COMMITMENT_COLOR,
  getCalendarEvents,
  getPersonalBlockEvents,
  isSeasonInSession,
  type WorksheetRBCEvent,
  type CourseRBCEvent,
  type WalkBefore,
} from '../../utilities/calendar';
import {
  getCalendarDisplayEvents,
  groupOverlappingMeetings,
  type CalendarDisplayEvent,
} from '../../utilities/calendarConflicts';
import type { PersonalBlock } from '../../utilities/personalBlock';
import {
  getBuildingCodeFromLocation,
  getWalkingMinutes,
} from '../../utilities/walking';
import './react-big-calendar-override.css';

const MAX_WALK_GAP_MINUTES = 30;
const WALK_MODAL_SELECT_SUPPRESSION_MS = 350;
const WALK_MODAL_CLOSE_SUPPRESSION_MS = 600;

type WorksheetCalendarProps = {
  readonly showWalkingTimes?: boolean;
  readonly onEditCommitment?: (block?: PersonalBlock) => void;
};

type WalkPair = {
  minutes: number;
  gapMinutes: number;
  fromCode: string;
  toCode: string;
  previousEvent: CourseRBCEvent;
  nextEvent: CourseRBCEvent;
};

function findFarthestWalkPair(
  previousEvents: CourseRBCEvent[],
  nextEvents: CourseRBCEvent[],
): WalkPair | null {
  let best: WalkPair | null = null;
  for (const previous of previousEvents) {
    const fromCode = getBuildingCodeFromLocation(previous.location);
    if (!fromCode) continue;
    for (const next of nextEvents) {
      const gapMinutes =
        (next.start.getTime() - previous.end.getTime()) / 60000;
      if (gapMinutes < 0 || gapMinutes > MAX_WALK_GAP_MINUTES) continue;
      const toCode = getBuildingCodeFromLocation(next.location);
      if (!toCode) continue;
      const minutes = getWalkingMinutes(fromCode, toCode);
      if (minutes === null || minutes <= 0) continue;
      if (!best || minutes > best.minutes) {
        best = {
          minutes,
          gapMinutes,
          fromCode,
          toCode,
          previousEvent: previous,
          nextEvent: next,
        };
      }
    }
  }
  return best;
}

function buildWalkBeforeMap(events: CourseRBCEvent[]): Map<string, WalkBefore> {
  const byDay = new Map<number, CourseRBCEvent[]>();
  for (const event of events) {
    const day = event.start.getDay();
    const dayEvents = byDay.get(day) ?? [];
    dayEvents.push(event);
    byDay.set(day, dayEvents);
  }

  const walkBeforeMap = new Map<string, WalkBefore>();
  for (const dayEvents of byDay.values()) {
    const clusters = groupOverlappingMeetings(dayEvents);

    for (let i = 0; i < clusters.length - 1; i += 1) {
      const previous = clusters[i]!;
      const next = clusters[i + 1]!;
      const gapMinutes =
        (next.start.getTime() - previous.end.getTime()) / 60000;
      if (gapMinutes < 0 || gapMinutes > MAX_WALK_GAP_MINUTES) continue;

      const farthest = findFarthestWalkPair(previous.meetings, next.meetings);
      if (!farthest) continue;

      walkBeforeMap.set(courseMeetingKey(farthest.nextEvent), {
        minutes: farthest.minutes,
        gapMinutes: farthest.gapMinutes,
        fromCode: farthest.fromCode,
        toCode: farthest.toCode,
        fromClass: {
          courseCode: farthest.previousEvent.title,
          courseTitle: farthest.previousEvent.description,
          location: farthest.previousEvent.location || farthest.fromCode,
          start: farthest.previousEvent.start,
          end: farthest.previousEvent.end,
          color: farthest.previousEvent.color,
        },
        toClass: {
          courseCode: farthest.nextEvent.title,
          courseTitle: farthest.nextEvent.description,
          location: farthest.nextEvent.location || farthest.toCode,
          start: farthest.nextEvent.start,
          end: farthest.nextEvent.end,
          color: farthest.nextEvent.color,
        },
      });
    }
  }

  return walkBeforeMap;
}

function WorksheetCalendarEventWrapper({
  event,
  children,
}: {
  readonly event: CalendarDisplayEvent;
  readonly children?: ReactElement<{
    role?: string;
    tabIndex?: number;
    title?: string;
  }>;
}) {
  if (!children) return children;
  if (event.kind === 'conflict') {
    // The stack has its own row buttons, so its calendar wrapper is a group.
    return cloneElement(children, {
      role: 'group',
      tabIndex: undefined,
      title: undefined,
    });
  }
  return cloneElement(children, { title: formatCalendarEventTooltip(event) });
}

function WorksheetCalendar({
  showWalkingTimes = true,
  onEditCommitment,
}: WorksheetCalendarProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  // Shows the color picker's unsaved changes
  const { courses } = useColorPickerPreview();
  const {
    viewedSeason,
    setOpenColorPickerEvent,
    setOpenWorksheetMoveEvent,
    setCalendarHoverCourse,
    isCalendarViewLocked,
    calendarLockStart,
    calendarLockEnd,
    personalBlocks,
    hoverCourse,
    isMobile,
  } = useStore(
    useShallow((state) => ({
      hoverCourse: state.hoverCourse,
      isMobile: state.isMobile,
      viewedSeason: state.viewedSeason,
      setOpenColorPickerEvent: state.setOpenColorPickerEvent,
      setOpenWorksheetMoveEvent: state.setOpenWorksheetMoveEvent,
      setCalendarHoverCourse: state.setCalendarHoverCourse,
      isCalendarViewLocked: state.isCalendarViewLocked,
      calendarLockStart: state.calendarLockStart,
      calendarLockEnd: state.calendarLockEnd,
      personalBlocks: state.worksheetMemo.getIsReadonlyWorksheet(state)
        ? undefined
        : state.worksheetMemo
            .getCurWorksheet(state)
            .get(state.viewedSeason)
            ?.get(state.viewedWorksheetNumber)?.personalBlocks,
    })),
  );
  const eventStyleGetter = useEventStyle();
  // Only a hidden-course hover adds an event to the calendar.
  const previewCrn =
    !isMobile &&
    courses.some((course) => course.hidden && course.crn === hoverCourse)
      ? hoverCourse
      : null;
  const allEvents = useMemo((): WorksheetRBCEvent[] => {
    const calendarCourses =
      previewCrn !== null
        ? courses.map((course) =>
            course.hidden && course.crn === previewCrn
              ? { ...course, hidden: false }
              : course,
          )
        : courses;
    return [
      ...getCalendarEvents('rbc', calendarCourses, viewedSeason),
      ...getPersonalBlockEvents(personalBlocks ?? []),
    ];
  }, [courses, viewedSeason, personalBlocks, previewCrn]);
  const { earliest, latest, parsedEvents } = useMemo(() => {
    if (isCalendarViewLocked) {
      const filteredEvents = allEvents.filter((event) => {
        const eventEndHour = event.end.getHours();
        const eventEndMinutes = event.end.getMinutes();
        const eventStartHour = event.start.getHours();

        const endsBeforeStart =
          eventEndHour < calendarLockStart ||
          (eventEndHour === calendarLockStart && eventEndMinutes === 0);

        const startsAfterEnd = eventStartHour >= calendarLockEnd;

        return !endsBeforeStart && !startsAfterEnd;
      });

      return {
        earliest: new Date(0, 0, 0, calendarLockStart),
        latest: new Date(0, 0, 0, calendarLockEnd),
        parsedEvents: filteredEvents,
      };
    }
    if (allEvents.length === 0) {
      return {
        earliest: new Date(0, 0, 0, 8),
        latest: new Date(0, 0, 0, 18),
        parsedEvents: allEvents,
      };
    }
    const earliest = new Date(allEvents[0]!.start);
    const latest = new Date(allEvents[0]!.end);
    earliest.setMinutes(0);
    latest.setMinutes(59);
    for (const c of allEvents) {
      if (c.start.getHours() < earliest.getHours())
        earliest.setHours(c.start.getHours());
      if (c.end.getHours() > latest.getHours())
        latest.setHours(c.end.getHours());
    }
    return { earliest, latest, parsedEvents: allEvents };
  }, [allEvents, isCalendarViewLocked, calendarLockStart, calendarLockEnd]);

  const [walkBeforeByKey, setWalkBeforeByKey] = useState(
    new Map<string, WalkBefore>(),
  );
  const [selectedEvent, setSelectedEvent] = useState<CourseRBCEvent | null>(
    null,
  );
  const [selectedConflictId, setSelectedConflictId] = useState<string | null>(
    null,
  );
  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      const computed = buildWalkBeforeMap(
        parsedEvents.filter(
          (event): event is CourseRBCEvent =>
            event.kind === 'course' &&
            event.listing.crn !== previewCrn &&
            event.end > event.start,
        ),
      );
      if (!cancelled) setWalkBeforeByKey(computed);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [parsedEvents, previewCrn]);

  const meetingsWithWalks = useMemo(() => {
    if (!showWalkingTimes || walkBeforeByKey.size === 0) return parsedEvents;
    return parsedEvents.map((event) => {
      if (event.kind === 'personal') return event;
      const walkBefore = walkBeforeByKey.get(courseMeetingKey(event));
      return walkBefore ? { ...event, walkBefore } : event;
    });
  }, [parsedEvents, showWalkingTimes, walkBeforeByKey]);
  const displayEvents = useMemo(
    () => getCalendarDisplayEvents(meetingsWithWalks, previewCrn),
    [meetingsWithWalks, previewCrn],
  );
  const selectedConflict = displayEvents.find(
    (event) => event.kind === 'conflict' && event.id === selectedConflictId,
  );
  useEffect(() => {
    if (selectedConflictId && !selectedConflict) setSelectedConflictId(null);
  }, [selectedConflict, selectedConflictId]);
  const suppressSelectEventUntilRef = useRef(0);
  const walkModalOpenRef = useRef(false);
  const skipNextSelectEventRef = useRef(false);
  const clearSkipSelectTimeoutRef = useRef<number | null>(null);
  const armSelectSuppression = useCallback((durationMs: number) => {
    skipNextSelectEventRef.current = true;
    suppressSelectEventUntilRef.current = Math.max(
      suppressSelectEventUntilRef.current,
      Date.now() + durationMs,
    );
    if (clearSkipSelectTimeoutRef.current)
      window.clearTimeout(clearSkipSelectTimeoutRef.current);
    clearSkipSelectTimeoutRef.current = window.setTimeout(() => {
      skipNextSelectEventRef.current = false;
      clearSkipSelectTimeoutRef.current = null;
    }, durationMs);
  }, []);
  const suppressCalendarEventSelection = useCallback(
    (interaction: WalkModalInteraction) => {
      if (interaction === 'open') walkModalOpenRef.current = true;
      if (interaction === 'close') walkModalOpenRef.current = false;
      const suppressionWindowMs =
        interaction === 'close'
          ? WALK_MODAL_CLOSE_SUPPRESSION_MS
          : WALK_MODAL_SELECT_SUPPRESSION_MS;
      armSelectSuppression(suppressionWindowMs);
      setSelectedEvent(null);
    },
    [armSelectSuppression],
  );
  const openMeeting = useCallback(
    (event: WorksheetRBCEvent) => {
      if (event.kind === 'personal') {
        onEditCommitment?.(event.block);
        return;
      }
      setSelectedEvent(event);
      setSearchParams((prev) => {
        prev.set(
          'course-modal',
          `${event.listing.course.season_code}-${event.listing.crn}`,
        );
        return prev;
      });
    },
    [setSearchParams, onEditCommitment],
  );
  const calendarComponents = useMemo(
    () => ({
      eventWrapper: WorksheetCalendarEventWrapper,
      event: ({ event }: { readonly event: CalendarDisplayEvent }) =>
        event.kind === 'conflict' ? (
          <CalendarConflictCard
            conflict={event}
            onPick={openMeeting}
            onOpenDetails={() => setSelectedConflictId(event.id)}
            onHoverCourse={isMobile ? undefined : setCalendarHoverCourse}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
            }}
            // Highlight the matching worksheet list item
            onMouseEnter={
              event.kind === 'course' && !isMobile
                ? () => setCalendarHoverCourse(event.listing.crn)
                : undefined
            }
            onMouseLeave={
              event.kind === 'course' && !isMobile
                ? () => setCalendarHoverCourse(null)
                : undefined
            }
          >
            {event.kind === 'personal' ? (
              <CalendarEventLines
                title={event.title}
                subtitle={
                  event.block.updatedAt === undefined
                    ? undefined
                    : `Last updated: ${new Date(event.block.updatedAt).toLocaleDateString()}`
                }
              />
            ) : (
              <CalendarEvent
                event={event}
                onWalkModalInteraction={suppressCalendarEventSelection}
              />
            )}
          </div>
        ),
    }),
    [
      suppressCalendarEventSelection,
      openMeeting,
      isMobile,
      setCalendarHoverCourse,
    ],
  );
  useEffect(() => {
    if (!selectedEvent) return;
    const selectedMeetingKey = courseMeetingKey(selectedEvent);
    const hasSelectedEvent = meetingsWithWalks.some(
      (event) =>
        event.kind === 'course' &&
        courseMeetingKey(event) === selectedMeetingKey,
    );
    if (!hasSelectedEvent) setSelectedEvent(null);
  }, [meetingsWithWalks, selectedEvent]);
  useEffect(() => {
    if (!searchParams.has('course-modal')) setSelectedEvent(null);
  }, [searchParams]);
  useEffect(
    () => () => {
      if (clearSkipSelectTimeoutRef.current)
        window.clearTimeout(clearSkipSelectTimeoutRef.current);
      walkModalOpenRef.current = false;
    },
    [],
  );
  const handleSelectEvent = useCallback(
    (event: CalendarDisplayEvent, clickEvent: SyntheticEvent<HTMLElement>) => {
      if (event.kind === 'conflict') return;
      if (event.kind === 'personal') {
        openMeeting(event);
        return;
      }
      if (walkModalOpenRef.current) return;
      const { target } = clickEvent;
      if (
        target instanceof Element &&
        target.closest('[data-walk-modal-trigger="true"]')
      ) {
        setSelectedEvent(null);
        return;
      }
      if (skipNextSelectEventRef.current) {
        skipNextSelectEventRef.current = false;
        if (clearSkipSelectTimeoutRef.current) {
          window.clearTimeout(clearSkipSelectTimeoutRef.current);
          clearSkipSelectTimeoutRef.current = null;
        }
        setSelectedEvent(null);
        return;
      }
      if (Date.now() < suppressSelectEventUntilRef.current) {
        setSelectedEvent(null);
        return;
      }
      openMeeting(event);
    },
    [openMeeting],
  );
  return (
    <>
      <Calendar
        // Show Mon-Fri
        defaultView="work_week"
        views={['work_week']}
        events={displayEvents}
        min={earliest}
        max={latest}
        localizer={localizer}
        toolbar={false}
        dayLayoutAlgorithm="no-overlap"
        // The library has no prop to turn off the current time line
        className={
          isSeasonInSession(viewedSeason, new Date())
            ? 'worksheet-calendar'
            : 'worksheet-calendar hide-current-time'
        }
        selected={selectedEvent}
        onSelectEvent={handleSelectEvent}
        onKeyPressEvent={(event, keyboardEvent) => {
          const { nativeEvent } = keyboardEvent;
          if (
            keyboardEvent.target === keyboardEvent.currentTarget &&
            nativeEvent instanceof KeyboardEvent &&
            (nativeEvent.key === 'Enter' || nativeEvent.key === ' ')
          ) {
            keyboardEvent.preventDefault();
            handleSelectEvent(event, keyboardEvent);
          }
        }}
        components={calendarComponents}
        eventPropGetter={(event) => {
          if (event.kind === 'course') return eventStyleGetter(event);
          if (event.kind === 'conflict')
            return { className: calendarConflictEventClassName };

          return {
            style: {
              backgroundColor: PERSONAL_COMMITMENT_COLOR,
              color: 'white',
              border: '2px dashed white',
            },
          };
        }}
        tooltipAccessor={undefined}
      />
      {selectedConflict?.kind === 'conflict' && (
        <CalendarConflictPicker
          key={selectedConflict.id}
          conflict={selectedConflict}
          onHide={() => setSelectedConflictId(null)}
          onPick={(event) => {
            setSelectedConflictId(null);
            openMeeting(event);
          }}
        />
      )}
      <ColorPickerModal onClose={() => setOpenColorPickerEvent(null)} />
      <WorksheetMoveModal onClose={() => setOpenWorksheetMoveEvent(null)} />
    </>
  );
}
export default WorksheetCalendar;
