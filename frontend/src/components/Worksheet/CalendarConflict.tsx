import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { BsChevronRight, BsExclamationTriangleFill } from 'react-icons/bs';
import chroma from 'chroma-js';
import {
  CalendarCourseText,
  CalendarEventLines,
  WalkDetailsModal,
} from './CalendarEvent';
import WorksheetHideButton from './WorksheetHideButton';
import { useStore } from '../../store';
import {
  formatCalendarEventTooltip,
  PERSONAL_COMMITMENT_COLOR,
  type CourseRBCEvent,
  type WorksheetRBCEvent,
  type WalkBefore,
} from '../../utilities/calendar';
import {
  getConflictWindows,
  scheduleMeetingKey,
  type CalendarConflict,
} from '../../utilities/calendarConflicts';
import { formatSectionSuffix } from '../../utilities/course';
import styles from './CalendarConflict.module.css';

export const calendarConflictEventClassName = styles.conflictEvent;

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

function meetingLabel(event: WorksheetRBCEvent) {
  return event.kind === 'course'
    ? `${event.title}${formatSectionSuffix(event.listing.course)}`
    : event.title;
}

const MIN_STACK_ROW_HEIGHT = 18;

export function CalendarConflictCard({
  conflict,
  onPick,
  onOpenDetails,
  onHoverCourse,
}: {
  readonly conflict: CalendarConflict;
  readonly onPick: (event: WorksheetRBCEvent) => void;
  readonly onOpenDetails: () => void;
  readonly onHoverCourse?: (
    crn: CourseRBCEvent['listing']['crn'] | null,
  ) => void;
}) {
  const hoveredCrn = useStore((state) =>
    state.isMobile ? null : state.hoverCourse,
  );
  const stackRef = useRef<HTMLDivElement>(null);
  const [rowCount, setRowCount] = useState(1);

  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack) return undefined;
    function measure() {
      if (stack) {
        setRowCount(
          Math.max(1, Math.floor(stack.clientHeight / MIN_STACK_ROW_HEIGHT)),
        );
      }
    }

    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(stack);
    return () => observer.disconnect();
  }, []);

  const remaining = Math.max(0, conflict.meetings.length - rowCount);
  const overflowLabel = `Show ${remaining} more ${remaining === 1 ? 'event' : 'events'}`;

  return (
    <div ref={stackRef} className={styles.stack}>
      <button
        type="button"
        className={styles.conflictDetails}
        aria-label={`Show details: ${conflict.title}`}
        aria-haspopup="dialog"
        title={conflict.title}
        onClick={onOpenDetails}
      >
        <BsExclamationTriangleFill aria-hidden />
      </button>
      {conflict.meetings.slice(0, rowCount).map((event, index) => {
        const isCourse = event.kind === 'course';
        const label = meetingLabel(event);
        const color = chroma(
          isCourse ? event.color : PERSONAL_COMMITMENT_COLOR,
        );
        const isHovered = isCourse && hoveredCrn === event.listing.crn;
        const time = timeFormatter.formatRange(event.start, event.end);
        const hover =
          isCourse && onHoverCourse
            ? () => onHoverCourse(event.listing.crn)
            : undefined;
        const resetHover =
          isCourse && onHoverCourse ? () => onHoverCourse(null) : undefined;
        return (
          <div
            key={`${scheduleMeetingKey(event)}-${index}`}
            className={styles.stackRow}
          >
            <button
              type="button"
              className={styles.courseRow}
              data-muted={hoveredCrn !== null && !isHovered ? '' : undefined}
              style={
                {
                  borderInlineStartColor: color.hex(),
                  '--conflict-row-background': color
                    .alpha(isHovered ? 0.4 : 0.2)
                    .css(),
                  '--conflict-row-png-background': chroma
                    .mix('#fff', color, 0.45, 'rgb')
                    .hex(),
                } as CSSProperties
              }
              aria-label={`${label}, ${time}`}
              title={formatCalendarEventTooltip(event)}
              onMouseEnter={hover}
              onMouseLeave={resetHover}
              onFocus={hover}
              onBlur={resetHover}
              onClick={() => onPick(event)}
            >
              {isCourse ? (
                <CalendarCourseText event={event} wrapMobileCode={false} />
              ) : (
                <CalendarEventLines title={event.title} />
              )}
            </button>
            {remaining > 0 && index === rowCount - 1 && (
              <button
                type="button"
                className={styles.more}
                aria-label={`${overflowLabel} in this conflict`}
                aria-haspopup="dialog"
                title={overflowLabel}
                onClick={onOpenDetails}
              >
                +{remaining}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CalendarConflictPicker({
  conflict,
  onHide,
  onPick,
}: {
  readonly conflict: CalendarConflict;
  readonly onHide: () => void;
  readonly onPick: (event: WorksheetRBCEvent) => void;
}) {
  const [walk, setWalk] = useState<WalkBefore | null>(null);
  const isReadonlyWorksheet = useStore((state) =>
    state.worksheetMemo.getIsReadonlyWorksheet(state),
  );
  const setOpenColorPickerEvent = useStore(
    (state) => state.setOpenColorPickerEvent,
  );
  const setOpenWorksheetMoveEvent = useStore(
    (state) => state.setOpenWorksheetMoveEvent,
  );
  const windows = getConflictWindows(conflict.meetings);

  if (walk)
    return <WalkDetailsModal walk={walk} show onHide={() => setWalk(null)} />;

  return (
    <Modal
      show
      onHide={onHide}
      centered
      scrollable
      aria-labelledby="schedule-conflict-heading"
    >
      <Modal.Header closeButton>
        <Modal.Title id="schedule-conflict-heading">
          Schedule conflict
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <ul className={styles.windows} aria-label="Overlapping times">
          {windows.map((window) => (
            <li key={window.start.getTime()}>
              <strong>
                {timeFormatter.formatRange(window.start, window.end)}
              </strong>
              <span>
                {[...new Set(window.meetings.map(meetingLabel))].join(', ')}
              </span>
            </li>
          ))}
        </ul>
        <ul className={styles.meetings} aria-label="Events">
          {conflict.meetings.map((event, index) => (
            <li key={`${scheduleMeetingKey(event)}-${index}`}>
              <button
                type="button"
                className={styles.meeting}
                onClick={() => onPick(event)}
              >
                <span className={styles.meetingText}>
                  <strong>{meetingLabel(event)}</strong>
                  <span>
                    {event.kind === 'course'
                      ? event.description
                      : 'Personal commitment'}
                  </span>
                  <span className={styles.meetingTime}>
                    {timeFormatter.formatRange(event.start, event.end)}
                  </span>
                </span>
                <BsChevronRight aria-hidden className={styles.chevron} />
              </button>
              {event.kind === 'course' && (
                <div className={styles.meetingActions}>
                  {event.walkBefore && (
                    <Button
                      variant="none"
                      size="sm"
                      className={styles.meetingAction}
                      onClick={() => setWalk(event.walkBefore ?? null)}
                    >
                      {event.walkBefore.minutes} min walk
                    </Button>
                  )}
                  {!isReadonlyWorksheet && (
                    <>
                      <WorksheetHideButton
                        crn={event.listing.crn}
                        hidden={false}
                        className={styles.meetingAction}
                      />
                      <Button
                        variant="none"
                        size="sm"
                        className={styles.meetingAction}
                        onClick={() => {
                          onHide();
                          setOpenColorPickerEvent(event);
                        }}
                      >
                        Change color
                      </Button>
                      <Button
                        variant="none"
                        size="sm"
                        className={styles.meetingAction}
                        onClick={() => {
                          onHide();
                          setOpenWorksheetMoveEvent(event);
                        }}
                      >
                        Move course
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Modal.Body>
    </Modal>
  );
}
