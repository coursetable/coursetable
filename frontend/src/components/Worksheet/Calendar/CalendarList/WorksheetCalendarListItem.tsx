import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ListGroup, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { BsExclamationTriangleFill } from 'react-icons/bs';
import { useShallow } from 'zustand/react/shallow';
import { useWorksheetCalendarListContext } from './WorksheetCalendarListContext';
import type { CatalogListing } from '../../../../queries/api/catalog';
import { useStore } from '../../../../store';
import { getPreviewCalendarEvent } from '../../../../utilities/calendar';
import {
  formatSectionSuffix,
  toLocationsSummary,
} from '../../../../utilities/course';
import { useCourseModalLink } from '../../../../utilities/display';
import {
  parseFinalExam,
  formatFinalExam,
} from '../../../../utilities/finalExam';
import WorksheetHideButton from '../../CourseActions/WorksheetHideButton';
import WorksheetToggleButton from '../../CourseActions/WorksheetToggleButton/WorksheetToggleButton';
import styles from './WorksheetCalendarListItem.module.css';

// Popper anchors left-placed overlays to the right edge of the page by
// default, so they jump when the modal's scroll lock hides the scrollbar.
// Always position from the top-left instead.
const colorTooltipPopperConfig = {
  modifiers: [{ name: 'computeStyles', options: { adaptive: false } }],
};

type WorksheetCalendarListItemProps = {
  readonly listing: CatalogListing;
  readonly color: string;
  readonly hidden: boolean;
};

export default function WorksheetCalendarListItem({
  listing,
  color,
  hidden,
}: WorksheetCalendarListItemProps) {
  const {
    showLocation,
    showFinalExam,
    showMissingLocationIcon,
    highlightBuilding,
    missingBuildingCodes,
    hideTooltipContext,
  } = useWorksheetCalendarListContext();
  const target = useCourseModalLink(listing);
  const setHoverCourse = useStore((state) => state.setHoverCourse);
  const setCalendarHoverCourse = useStore(
    (state) => state.setCalendarHoverCourse,
  );
  // Hidden courses have no calendar block, so a leftover calendar hover
  // (e.g. the block was hidden from under the cursor) shouldn't show
  const isCalendarHovered = useStore(
    (state) => !hidden && state.calendarHoverCourse === listing.crn,
  );
  const {
    viewedPerson,
    viewedSeason,
    user,
    isReadonlyWorksheet,
    setOpenColorPickerEvent,
  } = useStore(
    useShallow((state) => ({
      viewedPerson: state.viewedPerson,
      viewedSeason: state.viewedSeason,
      user: state.user,
      isReadonlyWorksheet: state.worksheetMemo.getIsReadonlyWorksheet(state),
      setOpenColorPickerEvent: state.setOpenColorPickerEvent,
    })),
  );
  const finalExam = parseFinalExam(listing.course.final_exam);
  const locationSummary = toLocationsSummary(listing.course, user?.hasEvals);
  const locationDisplay =
    locationSummary === 'TBA' ? 'Location: TBA' : locationSummary;
  const missingCoordinate =
    showMissingLocationIcon &&
    listing.course.course_meetings.some((meeting) => {
      const code = meeting.location?.building.code;
      return Boolean(code && missingBuildingCodes.has(code));
    });
  const isHighlighted =
    Boolean(highlightBuilding) &&
    listing.course.course_meetings.some(
      (meeting) => meeting.location?.building.code === highlightBuilding,
    );
  const missingLocation =
    !locationSummary ||
    locationSummary.toUpperCase() === 'TBA' ||
    missingCoordinate;

  return (
    <ListGroup.Item
      className={clsx(
        styles.listItem,
        isHighlighted && styles.listItemHighlighted,
        hidden && styles.listItemHidden,
        isCalendarHovered && styles.listItemHovered,
        'py-1',
        'px-2',
      )}
      style={{ '--course-color': color } as React.CSSProperties}
      onMouseEnter={() => {
        setHoverCourse(listing.crn);
        // The cursor left the calendar, even if its mouseleave never fired
        setCalendarHoverCourse(null);
      }}
      onMouseLeave={() => setHoverCourse(null)}
    >
      {isReadonlyWorksheet ? (
        <span className={styles.colorTab} aria-hidden="true" />
      ) : (
        <OverlayTrigger
          placement="left"
          flip
          trigger="hover"
          popperConfig={colorTooltipPopperConfig}
          overlay={
            <Tooltip
              id={`color-tab-${listing.crn}`}
              className={styles.colorTabTooltip}
            >
              <small>Change color</small>
            </Tooltip>
          }
        >
          <button
            type="button"
            className={clsx(styles.colorTab, styles.colorTabEditable)}
            onClick={() =>
              setOpenColorPickerEvent(
                getPreviewCalendarEvent(listing, color, viewedSeason),
              )
            }
            aria-label={`Change color of ${listing.course_code}`}
          />
        </OverlayTrigger>
      )}
      <Link
        to={target}
        className={clsx(
          styles.courseCode,
          hidden && styles.courseCodeHidden,
          'ps-1 pe-2',
        )}
      >
        <strong>{listing.course_code}</strong>
        {formatSectionSuffix(listing.course)}
        <br />
        <span className={styles.courseTitle}>{listing.course.title}</span>
        {showLocation && (
          <span className={styles.courseDetail}>
            {locationDisplay}
            {showMissingLocationIcon && missingLocation && (
              <OverlayTrigger
                placement="top"
                overlay={
                  <Tooltip id={`location-warning-${listing.crn}`}>
                    {missingCoordinate
                      ? "We don't have map coordinates for this building yet."
                      : 'Location not yet available.'}
                  </Tooltip>
                }
              >
                <span className={styles.tbaIconWrapper}>
                  <BsExclamationTriangleFill
                    className={styles.tbaIcon}
                    size={13}
                  />
                </span>
              </OverlayTrigger>
            )}
          </span>
        )}
        {showFinalExam && (
          <span className={styles.courseDetail}>
            {formatFinalExam(finalExam)}
            {finalExam === 'unannounced' && (
              <span className={styles.tbaIconWrapper}>
                <BsExclamationTriangleFill
                  className={styles.tbaIcon}
                  size={13}
                />
              </span>
            )}
          </span>
        )}
      </Link>
      <div className="d-flex align-items-center gap-1">
        {viewedPerson === 'me' && (
          <WorksheetHideButton
            crn={listing.crn}
            hidden={hidden}
            className={clsx(
              styles.hideButton,
              !hidden && styles.hideButtonHidden,
            )}
            context={hideTooltipContext}
          />
        )}
        <WorksheetToggleButton listing={listing} modal={false} />
      </div>
    </ListGroup.Item>
  );
}
