import { useMemo } from 'react';
import { Tooltip, OverlayTrigger, Fade } from 'react-bootstrap';
import { MdErrorOutline } from 'react-icons/md';
import { CUR_YEAR } from '../../../../config';
import { useWorksheetInfo } from '../../../../hooks/useFerry';
import { useStore } from '../../../../store';
import {
  checkConflict,
  getPersonalBlockConflicts,
  type ListingWithTimes,
} from '../../../../utilities/course';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetToggleButton components.
import styles from './WorksheetToggleButton.module.css';

export type ListingWithHistoricalInfo = ListingWithTimes & {
  course: ListingWithTimes['course'] & {
    same_course_id?: number;
  };
};

function CourseConflictIcon({
  listing,
  inWorksheet,
  modal,
  worksheetNumber,
}: {
  readonly listing: ListingWithHistoricalInfo;
  readonly inWorksheet: boolean;
  readonly modal: boolean;
  readonly worksheetNumber: number;
}) {
  const worksheets = useStore((state) => state.worksheets);

  const { data } = useWorksheetInfo(
    worksheets,
    listing.course.season_code,
    worksheetNumber,
  );

  const warning = useMemo(() => {
    const blocks =
      worksheets?.get(listing.course.season_code)?.get(worksheetNumber)
        ?.personalBlocks ?? [];
    const courseConflicts =
      inWorksheet || modal ? [] : checkConflict(data, listing);
    const conflictNames = [
      ...courseConflicts.map((course) => course.course_code),
      ...getPersonalBlockConflicts(blocks, listing).map((block) => block.title),
    ];
    if (conflictNames.length > 0)
      return `Conflicts with: ${conflictNames.join(', ')}`;
    if (inWorksheet) return undefined;
    if (modal) {
      if (!CUR_YEAR.includes(listing.course.season_code))
        return 'This will add to a worksheet of a semester that has already ended.';
      return undefined;
    }
    return undefined;
  }, [inWorksheet, modal, listing, data, worksheets, worksheetNumber]);

  return (
    <Fade in={Boolean(warning)}>
      <div className={styles.courseConflictIcon}>
        {warning && (
          <OverlayTrigger
            placement="top"
            overlay={(props) => (
              <Tooltip
                {...props}
                id={`worksheet-toggle-conflict-${listing.crn}-tooltip`}
              >
                <small>{warning}</small>
              </Tooltip>
            )}
          >
            <span>
              <MdErrorOutline color="#fc4103" size={modal ? 16 : 13} />
            </span>
          </OverlayTrigger>
        )}
      </div>
    </Fade>
  );
}

export default CourseConflictIcon;
