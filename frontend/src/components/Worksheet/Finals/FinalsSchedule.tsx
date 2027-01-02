import { useMemo } from 'react';
import { Calendar } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useShallow } from 'zustand/react/shallow';
import { useAcademicCalendar } from '../../../hooks/useAcademicCalendar';
import { useWorksheetCourses } from '../../../hooks/useWorksheetCourses';
import type { WorksheetCourse } from '../../../slices/WorksheetSlice';
import { useStore } from '../../../store';
import { localizer, type CourseRBCEvent } from '../../../utilities/calendar';
import {
  getFinalExams,
  getFinalsDays,
  isInFinals,
} from '../../../utilities/finalExam';
import Spinner from '../../Spinner';
import { useEventStyle } from '../Calendar/CalendarEvent/useEventStyle';
import CalendarEventWrapper from '../Calendar/CalendarEventWrapper';
import { useCalendarEventSelection } from '../Calendar/useCalendarEventSelection';
import { ColorPickerModal } from '../ColorPicker/ColorPickerModal';
import { WorksheetMoveModal } from '../CourseActions/WorksheetMoveModal';
import '../Calendar/react-big-calendar-override.css';
import styles from './FinalsSchedule.module.css';

// Exams always start at 9am, 2pm, or 7pm
const earliest = new Date(0, 0, 0, 9);
const latest = new Date(0, 0, 0, 22);
const minutesBetweenExams = 5 * 60;

function DayHeader({
  date,
  label,
}: {
  readonly date: Date;
  readonly label: string;
}) {
  const isMobile = useStore((state) => state.isMobile);
  return (
    <>
      {label}
      {isMobile ? <br /> : ' '}
      {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
    </>
  );
}

function CourseCodes({
  label,
  courses,
}: {
  readonly label: string;
  readonly courses: WorksheetCourse[];
}) {
  if (courses.length === 0) return null;
  return (
    <div>
      <strong>{label}:</strong>{' '}
      {courses.map((course) => course.listing.course_code).join(', ')}
    </div>
  );
}

function FinalsSchedule() {
  const {
    season,
    isMobile,
    hoverCourse,
    setCalendarHoverCourse,
    setOpenColorPickerEvent,
    setOpenWorksheetMoveEvent,
  } = useStore(
    useShallow((state) => ({
      // Opening an exported worksheet doesn't change the viewed season
      season: state.exoticWorksheet?.data.season ?? state.viewedSeason,
      isMobile: state.isMobile,
      hoverCourse: state.hoverCourse,
      setCalendarHoverCourse: state.setCalendarHoverCourse,
      setOpenColorPickerEvent: state.setOpenColorPickerEvent,
      setOpenWorksheetMoveEvent: state.setOpenWorksheetMoveEvent,
    })),
  );
  // Shows the color picker's unsaved changes
  const { courses } = useWorksheetCourses();
  const eventStyleGetter = useEventStyle();
  const { calendar: academicCalendar, loading } = useAcademicCalendar(season);
  const finals = academicCalendar?.finals;

  const { events, unannounced, noExam } = useMemo(() => {
    // Hovering a hidden course in the list previews its exam
    const previewCrn = isMobile ? null : hoverCourse;
    return getFinalExams(
      previewCrn
        ? courses.map((course) =>
            course.hidden && course.crn === previewCrn
              ? { ...course, hidden: false }
              : course,
          )
        : courses,
    );
  }, [courses, hoverCourse, isMobile]);
  const { selectedEvent, suppressCalendarEventSelection, handleSelectEvent } =
    useCalendarEventSelection(events, undefined);

  const calendarComponents = useMemo(
    () => ({
      header: DayHeader,
      event: ({ event }: { readonly event: CourseRBCEvent }) => (
        <CalendarEventWrapper
          event={event}
          personalBlocks={undefined}
          isMobile={isMobile}
          setCalendarHoverCourse={setCalendarHoverCourse}
          suppressCalendarEventSelection={suppressCalendarEventSelection}
        />
      ),
    }),
    [isMobile, setCalendarHoverCourse, suppressCalendarEventSelection],
  );

  // The first day of each week
  const weeks = getFinalsDays(
    finals,
    events.map((event) => event.start),
  ).filter((day) => day.getDay() === 0);
  // There haven't been weekend exams since fall 2025, but older seasons have
  // them
  const view = events.some((event) => [0, 6].includes(event.start.getDay()))
    ? 'week'
    : 'work_week';

  return (
    <div className={styles.container}>
      {loading ? (
        <Spinner message="Loading finals schedule..." />
      ) : weeks.length === 0 ? (
        <div className={styles.empty}>
          The finals schedule for this season isn&apos;t available.
        </div>
      ) : (
        weeks.map((week) => (
          <Calendar
            key={week.getTime()}
            className={styles.week}
            view={view}
            views={[view]}
            onView={() => {}}
            date={week}
            onNavigate={() => {}}
            events={events}
            min={earliest}
            max={latest}
            // Labels at the exam times, with a line halfway between them
            step={minutesBetweenExams / 2}
            timeslots={2}
            localizer={localizer}
            toolbar={false}
            selected={selectedEvent}
            onSelectEvent={handleSelectEvent}
            components={calendarComponents}
            eventPropGetter={eventStyleGetter}
            dayPropGetter={(day) =>
              finals && !isInFinals(finals, day)
                ? { className: styles.outsideFinals }
                : {}
            }
            tooltipAccessor={undefined}
          />
        ))
      )}
      {unannounced.length + noExam.length > 0 && (
        <div className={styles.unscheduled}>
          <CourseCodes label="Exam not announced" courses={unannounced} />
          <CourseCodes label="No final exam" courses={noExam} />
        </div>
      )}
      <ColorPickerModal onClose={() => setOpenColorPickerEvent(null)} />
      <WorksheetMoveModal onClose={() => setOpenWorksheetMoveEvent(null)} />
    </div>
  );
}

export default FinalsSchedule;
