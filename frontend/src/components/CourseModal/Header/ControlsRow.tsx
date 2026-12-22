import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  DropdownButton,
  Dropdown,
  OverlayTrigger,
  Tooltip,
} from 'react-bootstrap';
import { FaRegShareFromSquare } from 'react-icons/fa6';
import { IoIosMore } from 'react-icons/io';
import { toast } from 'sonner';

import { CUR_YEAR } from '../../../config';
import type { CourseModalPrefetchListingDataFragment } from '../../../generated/graphql-types';
import { useModalHistory } from '../../../hooks/useModalHistory';
import { useStore } from '../../../store';
import WishlistToggleButton from '../../Wishlist/WishlistToggleButton';
import WorksheetToggleButton from '../../Worksheet/CourseActions/WorksheetToggleButton/WorksheetToggleButton';
import styles from './ControlsRow.module.css';

function copyToClipboard(text: string, successMessage: string) {
  navigator.clipboard.writeText(text).then(
    () => {
      toast.success(successMessage);
    },
    (err: unknown) => {
      console.error('Error copying to clipboard: ', err);
      toast.error('Failed to copy to clipboard (try manual copy)');
    },
  );
}

function ShareButton({
  listing,
}: {
  readonly listing: CourseModalPrefetchListingDataFragment;
}) {
  const getCourseUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const courseModal = params.get('course-modal');
    return `${window.location.origin}/catalog${
      courseModal !== null ? `?course-modal=${courseModal}` : ''
    }`;
  };

  return (
    <DropdownButton
      as="div"
      drop="down"
      title={<FaRegShareFromSquare size={20} />}
      variant="none"
      className={styles.shareDropdown}
    >
      <Dropdown.Item
        onClick={() =>
          copyToClipboard(listing.course_code, 'Course code copied!')
        }
      >
        Copy course code
      </Dropdown.Item>
      <Dropdown.Item
        onClick={() => copyToClipboard(getCourseUrl(), 'URL copied!')}
      >
        Copy course URL
      </Dropdown.Item>
    </DropdownButton>
  );
}

function MoreButton({
  listing,
}: {
  readonly listing: CourseModalPrefetchListingDataFragment;
}) {
  const { closeModal } = useModalHistory();
  return (
    <DropdownButton
      as="div"
      drop="down"
      title={<IoIosMore size={20} />}
      variant="none"
      className={styles.moreDropdown}
    >
      <Dropdown.Item
        as={Link}
        to="/faq#how_do_i_report_a_data_error"
        onClick={closeModal}
      >
        Report an error
      </Dropdown.Item>
      <Dropdown.Item
        href={`https://courses.yale.edu/?details&srcdb=${listing.course.season_code}&crn=${listing.crn}`}
        target="_blank"
        rel="noreferrer"
      >
        Open in Yale Course Search
      </Dropdown.Item>
      <Dropdown.Item
        href={`https://ivy.yale.edu/course-stats/course/courseDetail?termCode=${listing.course.season_code}&courseNumber=${listing.course_code.split(' ')[1]!}&subjectCode=${encodeURIComponent(listing.course_code.split(' ')[0]!)}`}
        target="_blank"
        rel="noreferrer"
      >
        Open Course Demand Statistics
      </Dropdown.Item>
      {!CUR_YEAR.includes(listing.course.season_code) && (
        <Dropdown.Item
          href={`https://oce.app.yale.edu/ocedashboard/studentViewer/courseSummary?termCode=${listing.course.season_code}&crn=${listing.crn}`}
          target="_blank"
          rel="noreferrer"
        >
          Open in OCE
        </Dropdown.Item>
      )}
    </DropdownButton>
  );
}

type Tab = {
  readonly label: string;
  readonly value: 'overview' | 'evals' | 'notes';
  readonly disabledMessage?: string;
};

function ViewTabs({
  currentTab,
  tabs,
  onSelectTab,
}: {
  readonly currentTab: Tab['value'];
  readonly tabs: Tab[];
  readonly onSelectTab: (value: Tab['value']) => void;
}) {
  return (
    <div className={styles.tabs}>
      {tabs.map(({ label, value, disabledMessage }) => {
        if (disabledMessage) {
          return (
            <OverlayTrigger
              key={value}
              placement="top"
              overlay={(props) => (
                <Tooltip {...props} id={`popover-disabled-${value}`}>
                  {disabledMessage}
                </Tooltip>
              )}
            >
              <span className={clsx(styles.tabButton, styles.tabDisabled)}>
                {label}
              </span>
            </OverlayTrigger>
          );
        }
        return (
          <button
            key={value}
            aria-current={currentTab === value}
            type="button"
            onClick={() => onSelectTab(value)}
            className={clsx(
              styles.tabButton,
              currentTab === value && styles.tabSelected,
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export default function ModalHeaderControls({
  listing,
  view,
  setView,
}: {
  readonly listing: CourseModalPrefetchListingDataFragment;
  readonly view: 'overview' | 'evals' | 'notes';
  readonly setView: (value: 'overview' | 'evals' | 'notes') => void;
}) {
  const user = useStore((state) => state.user);
  return (
    <div className={styles.modalControls}>
      <ViewTabs
        tabs={[
          { label: 'Overview', value: 'overview' },
          {
            label: 'Evaluations',
            value: 'evals',
            // Don't show eval tab if there are no responses to show
            disabledMessage: listing.course.evaluation_statistic
              ? undefined
              : 'This course has no evaluations to show.',
          },
          {
            label: 'My Notes',
            value: 'notes',
            disabledMessage: user ? undefined : 'Log in to write notes.',
          },
        ]}
        onSelectTab={setView}
        currentTab={view}
      />
      <div className={styles.toolBar}>
        <WorksheetToggleButton listing={listing} modal />
        <div className={styles.toolbarIconSlot}>
          <WishlistToggleButton listing={listing} modal />
        </div>
        <div className={styles.toolbarIconSlot}>
          <ShareButton listing={listing} />
        </div>
        <div className={styles.toolbarIconSlot}>
          <MoreButton listing={listing} />
        </div>
      </div>
    </div>
  );
}
