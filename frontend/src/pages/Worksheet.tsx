import { useEffect, useMemo, useState } from 'react';
import * as Sentry from '@sentry/react';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';
import {
  FaCalendarWeek,
  FaLock,
  FaUnlock,
  FaCog,
  FaExpandAlt,
  FaCompressAlt,
} from 'react-icons/fa';
import { useShallow } from 'zustand/react/shallow';

import ErrorPage from './ErrorPage';
import NeedsLogin from './NeedsLogin';
import Spinner from '../components/Spinner';
import { SurfaceComponent } from '../components/Typography';
import WorksheetCalendarList from '../components/Worksheet/Calendar/CalendarList/WorksheetCalendarList';
import CalendarLockSettingsModal from '../components/Worksheet/Calendar/CalendarLockSettingsModal';
import PersonalBlockModal from '../components/Worksheet/Calendar/PersonalBlockModal';
import WorksheetCalendar from '../components/Worksheet/Calendar/WorksheetCalendar';
import FriendsDropdown from '../components/Worksheet/Dropdowns/FriendsDropdown/FriendsDropdown';
import SeasonDropdown from '../components/Worksheet/Dropdowns/SeasonDropdown/SeasonDropdown';
import WorksheetNumDropdown from '../components/Worksheet/Dropdowns/WorksheetNumberDropdown/WorksheetNumberDropdown';
import FinalsSchedule from '../components/Worksheet/Finals/FinalsSchedule';
import { useFinalsWeekends } from '../components/Worksheet/Finals/useFinalsWeekends';
import WorksheetList from '../components/Worksheet/List/WorksheetList';
import WorksheetMap from '../components/Worksheet/Map/WorksheetMap';
import WorksheetStats from '../components/Worksheet/Stats/WorksheetStats';

import { parseCoursesFromURL } from '../slices/WorksheetSlice';
import { useStore } from '../store';
import type { PersonalBlock } from '../utilities/personalBlock';
import styles from './Worksheet.module.css';

const SHOW_WALKING_TIMES_STORAGE_KEY = 'worksheet-calendar-show-walking-times';

function Worksheet() {
  const {
    isMobile,
    authStatus,
    worksheetLoading,
    worksheetError,
    worksheetView,
    isExoticWorksheet,
    isCalendarViewLocked,
    setCalendarViewLocked,
    setCalendarLockSettingsOpen,
    isReadonlyWorksheet,
    personalBlocks,
    viewedSeason,
    worksheetNumber,
    viewedPerson,
    user,
  } = useStore(
    useShallow((state) => ({
      isMobile: state.isMobile,
      authStatus: state.authStatus,
      worksheetLoading: state.worksheetLoading,
      worksheetError: state.worksheetError,
      worksheetView: state.worksheetView,
      isExoticWorksheet: state.worksheetMemo.getIsExoticWorksheet(state),
      isCalendarViewLocked: state.isCalendarViewLocked,
      setCalendarViewLocked: state.setCalendarViewLocked,
      setCalendarLockSettingsOpen: state.setCalendarLockSettingsOpen,
      isReadonlyWorksheet: state.worksheetMemo.getIsReadonlyWorksheet(state),
      personalBlocks: state.worksheetMemo.getIsReadonlyWorksheet(state)
        ? undefined
        : state.worksheetMemo
            .getCurWorksheet(state)
            .get(state.viewedSeason)
            ?.get(state.viewedWorksheetNumber)?.personalBlocks,
      viewedSeason: state.viewedSeason,
      worksheetNumber: state.viewedWorksheetNumber,
      viewedPerson: state.viewedPerson,
      user: state.user,
    })),
  );
  const { showWeekends, toggleWeekends } = useFinalsWeekends();
  const [expanded, setExpanded] = useState(false);
  const worksheetKey = [
    user?.netId,
    viewedPerson,
    viewedSeason,
    worksheetNumber,
    isReadonlyWorksheet,
  ].join(':');
  const [editor, setEditor] = useState<{
    worksheetKey: string;
    block?: PersonalBlock;
  } | null>(null);
  const canEditCommitments = Boolean(user) && !isReadonlyWorksheet;
  const [showWalkingTimes, setShowWalkingTimes] = useState(() => {
    if (typeof window === 'undefined') return true;
    const savedPreference = window.localStorage.getItem(
      SHOW_WALKING_TIMES_STORAGE_KEY,
    );
    if (savedPreference === null) return true;
    return savedPreference !== '0' && savedPreference !== 'false';
  });
  const emptyMissingBuildingCodes = useMemo(() => new Set<string>(), []);

  useEffect(() => {
    const exoticWorksheet = parseCoursesFromURL();
    useStore.setState({ exoticWorksheet });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      SHOW_WALKING_TIMES_STORAGE_KEY,
      showWalkingTimes ? '1' : '0',
    );
  }, [showWalkingTimes]);

  // Wait for search query to finish
  if (worksheetError) {
    Sentry.captureException(worksheetError);
    return <ErrorPage message="There seems to be an issue with our server" />;
  }
  if (worksheetLoading) return <Spinner message="Loading worksheet data..." />;
  // For unauthed users, they can only view exotic worksheets
  if (authStatus === 'unauthenticated' && !isExoticWorksheet)
    return <NeedsLogin redirect="/worksheet" message="your worksheet" />;
  if (worksheetView === 'map') return <WorksheetMap />;
  if (worksheetView === 'list' && !isMobile) return <WorksheetList />;
  const isFinalsView = worksheetView === 'finals';
  const LockIcon = isCalendarViewLocked ? FaLock : FaUnlock;
  const lockLabel = isCalendarViewLocked ? 'Unlock view' : 'Lock view';
  const weekendsLabel = showWeekends ? 'Hide weekends' : 'Show weekends';

  const FullScreenIcon = expanded ? FaCompressAlt : FaExpandAlt;
  const fullScreenLabel = expanded ? 'Compress calendar' : 'Expand calendar';

  // Mobile list view - show dropdowns and list
  if (worksheetView === 'list' && isMobile) {
    return (
      <>
        {!isExoticWorksheet && (
          <div className={styles.mobileListDropdowns}>
            <WorksheetNumDropdown mobile />
            <div className="d-flex">
              <SeasonDropdown mobile />
              <FriendsDropdown mobile />
            </div>
          </div>
        )}
        <WorksheetList />
      </>
    );
  }

  // Calendar view (default) or finals view
  return (
    <div className={styles.container}>
      {isMobile && !isExoticWorksheet && (
        <div className={styles.dropdowns}>
          <WorksheetNumDropdown mobile />
          <div className="d-flex">
            <SeasonDropdown mobile />
            <FriendsDropdown mobile />
          </div>
        </div>
      )}
      <SurfaceComponent className={styles.calendar}>
        {isFinalsView ? (
          <FinalsSchedule />
        ) : (
          <WorksheetCalendar
            showWalkingTimes={showWalkingTimes}
            onEditCommitment={
              canEditCommitments
                ? (block) => setEditor({ worksheetKey, block })
                : undefined
            }
          />
        )}
        {!isMobile && (
          <div className={styles.calendarControls}>
            <OverlayTrigger
              placement="top"
              overlay={
                <Tooltip id="worksheet-fullscreen-tooltip">
                  {fullScreenLabel} + new buttons! (beta)
                </Tooltip>
              }
            >
              <button
                type="button"
                className={styles.controlsTrigger}
                onClick={() => setExpanded((x) => !x)}
                aria-label={fullScreenLabel}
              >
                <FullScreenIcon className={styles.triggerIcon} size={11} />
                <span className={styles.betaIndicator} aria-hidden="true" />
              </button>
            </OverlayTrigger>

            {isFinalsView ? (
              <div className={styles.controlsMenu}>
                <button
                  type="button"
                  className={styles.controlBtn}
                  onClick={toggleWeekends}
                  aria-label={weekendsLabel}
                  title={weekendsLabel}
                >
                  <FaCalendarWeek size={11} />
                </button>
              </div>
            ) : (
              <div className={styles.controlsMenu}>
                <button
                  type="button"
                  className={styles.controlBtn}
                  onClick={() => setCalendarViewLocked(!isCalendarViewLocked)}
                  aria-label={lockLabel}
                  title={lockLabel}
                >
                  <LockIcon size={11} />
                </button>

                <button
                  type="button"
                  className={styles.controlBtn}
                  onClick={() => setCalendarLockSettingsOpen(true)}
                  aria-label="Calendar time range settings"
                  title="Calendar time range settings"
                >
                  <FaCog size={11} />
                </button>
              </div>
            )}
          </div>
        )}
      </SurfaceComponent>
      {(isMobile || !expanded) && (
        <div className={styles.calendarSidebar}>
          <WorksheetStats />
          <WorksheetCalendarList
            highlightBuilding={null}
            showLocation={false}
            showFinalExam={isFinalsView}
            showMissingLocationIcon={false}
            missingBuildingCodes={emptyMissingBuildingCodes}
            hideTooltipContext="calendar"
            showWalkingTimes={showWalkingTimes}
            onShowWalkingTimesChange={setShowWalkingTimes}
          />
          {canEditCommitments && !isFinalsView && (
            <Button onClick={() => setEditor({ worksheetKey })}>
              Add commitment
            </Button>
          )}
        </div>
      )}
      {editor?.worksheetKey === worksheetKey && canEditCommitments && (
        <PersonalBlockModal
          key={`${worksheetKey}-${editor.block?.id ?? 'new'}`}
          block={editor.block}
          blocks={personalBlocks ?? []}
          season={viewedSeason}
          worksheetNumber={worksheetNumber}
          onClose={() => setEditor(null)}
        />
      )}
      <CalendarLockSettingsModal />
    </div>
  );
}

export default Worksheet;
