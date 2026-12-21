import {
  CalendarEventBody,
  type WalkModalInteraction,
} from './CalendarEventBody';
import { useStore } from '../../../../store';
import type { CourseRBCEvent } from '../../../../utilities/calendar';
import WorksheetHideButton from '../../CourseActions/WorksheetHideButton';
import WorksheetItemActionsButton from '../../CourseActions/WorksheetItemActionsButton';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

function CalendarEvent({
  event,
  onWalkModalInteraction,
}: {
  readonly event: CourseRBCEvent;
  readonly onWalkModalInteraction?: (interaction: WalkModalInteraction) => void;
}) {
  const { listing } = event;
  const isReadonlyWorksheet = useStore((state) =>
    state.worksheetMemo.getIsReadonlyWorksheet(state),
  );

  return (
    <>
      <CalendarEventBody
        event={event}
        onWalkModalInteraction={onWalkModalInteraction}
      />
      {!isReadonlyWorksheet && (
        <div className={styles.eventButtons}>
          <WorksheetHideButton
            crn={listing.crn}
            // Course in calendar is never hidden
            hidden={false}
            className={styles.worksheetHideButton}
            color="var(--color-text-dark)"
          />
          <WorksheetItemActionsButton
            event={event}
            className={styles.worksheetHideButton}
          />
        </div>
      )}
    </>
  );
}

export default CalendarEvent;
