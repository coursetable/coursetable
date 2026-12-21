import { BsExclamationTriangleFill } from 'react-icons/bs';
import CalendarEvent from './CalendarEvent/CalendarEvent';
import type { WalkModalInteraction } from './CalendarEvent/CalendarEventBody';
import { CalendarEventLines } from './CalendarEvent/CalendarEventLines';
import type { Store } from '../../../store';
import {
  hasPersonalBlockConflict,
  type WorksheetRBCEvent,
} from '../../../utilities/calendar';
import type { PersonalBlock } from '../../../utilities/personalBlock';

function CalendarEventWrapper({
  event,
  personalBlocks,
  isMobile,
  setCalendarHoverCourse,
  suppressCalendarEventSelection,
}: {
  readonly event: WorksheetRBCEvent;
  readonly personalBlocks: PersonalBlock[] | undefined;
  readonly isMobile: boolean;
  readonly setCalendarHoverCourse: Store['setCalendarHoverCourse'];
  readonly suppressCalendarEventSelection: (
    interaction: WalkModalInteraction,
  ) => void;
}) {
  return (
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
        <>
          {hasPersonalBlockConflict(personalBlocks, event) && (
            <span title="Conflicts with a personal commitment">
              <BsExclamationTriangleFill aria-hidden="true" /> Personal conflict
            </span>
          )}
          <CalendarEvent
            event={event}
            onWalkModalInteraction={suppressCalendarEventSelection}
          />
        </>
      )}
    </div>
  );
}

export default CalendarEventWrapper;
