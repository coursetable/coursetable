import { useMemo } from 'react';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { LuEye, LuEyeOff } from 'react-icons/lu';

import { setCourseHidden } from '../../../../queries/api/worksheets';
import type { WorksheetCourse } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetCalendarList components.
import styles from './WorksheetCalendarList.module.css';

function HideAllButton({
  courses,
}: {
  readonly courses: readonly WorksheetCourse[];
}) {
  const viewedSeason = useStore((state) => state.viewedSeason);
  const viewedWorksheetNumber = useStore(
    (state) => state.viewedWorksheetNumber,
  );
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);

  const areHidden = useMemo(
    () => courses.length > 0 && courses.every((course) => course.hidden),
    [courses],
  );

  const HideShowIcon = areHidden ? LuEyeOff : LuEye;

  return (
    <OverlayTrigger
      placement="top"
      overlay={(props) => (
        <Tooltip id="worksheet-calendar-show-hide-tooltip" {...props}>
          <span>{areHidden ? 'Show' : 'Hide'} all</span>
        </Tooltip>
      )}
    >
      <Button
        onClick={async () => {
          await setCourseHidden({
            season: viewedSeason,
            worksheetNumber: viewedWorksheetNumber,
            crn: courses.map((course) => course.listing.crn),
            hidden: !areHidden,
          });
          await worksheetsRefresh();
        }}
        variant="none"
        className={styles.button}
        aria-label={`${areHidden ? 'Show' : 'Hide'} all`}
      >
        <HideShowIcon className={styles.icon} size={28} strokeWidth={1.7} />
      </Button>
    </OverlayTrigger>
  );
}

export default HideAllButton;
