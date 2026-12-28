import { useMemo } from 'react';
import clsx from 'clsx';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { BsEye, BsEyeSlash } from 'react-icons/bs';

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

  const HideShowIcon = areHidden ? BsEyeSlash : BsEye;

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
        className={clsx(styles.button, 'px-3 w-100')}
        aria-label={`${areHidden ? 'Show' : 'Hide'} all`}
      >
        <HideShowIcon className={clsx(styles.icon, 'my-auto pe-2')} size={32} />
      </Button>
    </OverlayTrigger>
  );
}

export default HideAllButton;
