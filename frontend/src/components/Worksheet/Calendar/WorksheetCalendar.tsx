import { useEffect, useMemo, useState } from 'react';
import { Calendar } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useShallow } from 'zustand/react/shallow';
import { useEventStyle } from './CalendarEvent/useEventStyle';
import CalendarEventWrapper from './CalendarEventWrapper';
import DayHeader from './DayHeader';
import { useCalendarEventSelection } from './useCalendarEventSelection';
import { buildWalkBeforeMap, eventKey } from './walkTimes';
import { useColorPickerPreview } from '../../../slices/CalendarSlice';
import { useStore } from '../../../store';
import {
  localizer,
  getCalendarEvents,
  getPersonalBlockEvents,
  isSeasonInSession,
  type WorksheetRBCEvent,
  type CourseRBCEvent,
  type WalkBefore,
} from '../../../utilities/calendar';
import type { PersonalBlock } from '../../../utilities/personalBlock';
import { ColorPickerModal } from '../ColorPicker/ColorPickerModal';
import { WorksheetMoveModal } from '../CourseActions/WorksheetMoveModal';
import './react-big-calendar-override.css';

type WorksheetCalendarProps = {
  readonly showWalkingTimes?: boolean;
  readonly onEditCommitment?: (block?: PersonalBlock) => void;
};

function WorksheetCalendar({
  showWalkingTimes = true,
  onEditCommitment,
}: WorksheetCalendarProps) {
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
    expandedDays,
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
      expandedDays: state.expandedDays,
      personalBlocks: state.worksheetMemo.getIsReadonlyWorksheet(state)
        ? undefined
        : state.worksheetMemo
            .getCurWorksheet(state)
            .get(state.viewedSeason)
            ?.get(state.viewedWorksheetNumber)?.personalBlocks,
    })),
  );
  const eventStyleGetter = useEventStyle();
  const allEvents = useMemo((): WorksheetRBCEvent[] => {
    // Hovering a hidden course in the list previews it on the calendar
    const previewCrn = isMobile ? null : hoverCourse;
    const calendarCourses = previewCrn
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
  }, [courses, viewedSeason, personalBlocks, hoverCourse, isMobile]);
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
  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      const computed = buildWalkBeforeMap(
        parsedEvents.filter(
          (event): event is CourseRBCEvent => event.kind === 'course',
        ),
      );
      if (!cancelled) setWalkBeforeByKey(computed);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [parsedEvents]);

  const displayEvents = useMemo(() => {
    if (!showWalkingTimes || walkBeforeByKey.size === 0) return parsedEvents;
    return parsedEvents.map((event) => {
      if (event.kind === 'personal') return event;
      const walkBefore = walkBeforeByKey.get(eventKey(event));
      return walkBefore ? { ...event, walkBefore } : event;
    });
  }, [parsedEvents, showWalkingTimes, walkBeforeByKey]);
  const { selectedEvent, suppressCalendarEventSelection, handleSelectEvent } =
    useCalendarEventSelection(displayEvents, onEditCommitment);
  const calendarComponents = useMemo(
    () => ({
      event: ({ event }: { readonly event: WorksheetRBCEvent }) => (
        <CalendarEventWrapper
          event={event}
          personalBlocks={personalBlocks}
          isMobile={isMobile}
          setCalendarHoverCourse={setCalendarHoverCourse}
          suppressCalendarEventSelection={suppressCalendarEventSelection}
        />
      ),
      header: DayHeader,
    }),
    [
      suppressCalendarEventSelection,
      personalBlocks,
      isMobile,
      setCalendarHoverCourse,
    ],
  );
  return (
    <>
      <Calendar
        // Show Mon-Fri
        defaultView="work_week"
        views={['work_week']}
        drilldownView={null}
        events={displayEvents}
        min={earliest}
        max={latest}
        localizer={localizer}
        toolbar={false}
        // The library has no prop to turn off the current time line
        className={
          isSeasonInSession(viewedSeason, new Date())
            ? undefined
            : 'hide-current-time'
        }
        selected={selectedEvent}
        onSelectEvent={handleSelectEvent}
        components={calendarComponents}
        dayPropGetter={(date) =>
          expandedDays.length > 0 && !expandedDays.includes(date.getDay())
            ? { className: 'day-collapsed' }
            : {}
        }
        eventPropGetter={(event) =>
          event.kind === 'course'
            ? eventStyleGetter(event)
            : {
                style: {
                  backgroundColor: '#687787',
                  color: 'white',
                  border: '2px dashed white',
                },
              }
        }
        tooltipAccessor={undefined}
      />
      <ColorPickerModal onClose={() => setOpenColorPickerEvent(null)} />
      <WorksheetMoveModal onClose={() => setOpenWorksheetMoveEvent(null)} />
    </>
  );
}
export default WorksheetCalendar;
