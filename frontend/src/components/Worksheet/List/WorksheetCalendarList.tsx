import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  Button,
  ButtonGroup,
  ListGroup,
  OverlayTrigger,
  Tooltip,
} from 'react-bootstrap';
import { CiSettings } from 'react-icons/ci';
import { TbCalendarUp } from 'react-icons/tb';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';

import ExportDropdown from './Export/ExportDropdown';
import HideAllButton from './HideAllButton';
import ImportRow from './Import/ImportRow';
import WorksheetSettingsModal from './Settings/WorksheetSettingsModal';
import WorksheetCalendarListContext from './WorksheetCalendarListContext';
import WorksheetCalendarListItem from './WorksheetCalendarListItem';
import { useColorPickerPreview } from '../../../slices/CalendarSlice';
import { useStore } from '../../../store';
import NoCourses from '../../Search/Results/NoCourses';
import { SurfaceComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetCalendarList components.
import styles from './WorksheetCalendarList.module.css';

type WorksheetCalendarListProps = {
  readonly highlightBuilding: string | null;
  readonly showLocation: boolean;
  readonly showMissingLocationIcon: boolean;
  readonly controlsMode: 'full' | 'hide-only' | 'none' | 'map';
  readonly missingBuildingCodes: Set<string>;
  readonly hideTooltipContext: 'calendar' | 'map';
  readonly showWalkingTimes?: boolean;
  readonly onShowWalkingTimesChange?: (showWalkingTimes: boolean) => void;
};

function WorksheetCalendarList({
  highlightBuilding,
  showLocation,
  showMissingLocationIcon,
  controlsMode,
  missingBuildingCodes,
  hideTooltipContext,
  showWalkingTimes = true,
  onShowWalkingTimesChange,
}: WorksheetCalendarListProps) {
  // Shows the color picker's unsaved changes
  const { courses } = useColorPickerPreview();
  const {
    viewedSeason,
    viewedWorksheetNumber,
    isReadonlyWorksheet,
    isExoticWorksheet,
    worksheetView,
    viewedPerson,
    worksheets,
    user,
  } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedWorksheetNumber: state.viewedWorksheetNumber,
      isReadonlyWorksheet: state.worksheetMemo.getIsReadonlyWorksheet(state),
      isExoticWorksheet: state.worksheetMemo.getIsExoticWorksheet(state),
      worksheetView: state.worksheetView,
      viewedPerson: state.viewedPerson,
      worksheets: state.worksheets,
      user: state.user,
    })),
  );

  const showControls = controlsMode !== 'none';
  const showHideButton = controlsMode !== 'none';
  const showSettings =
    (controlsMode === 'full' || controlsMode === 'map') &&
    !isExoticWorksheet &&
    viewedPerson === 'me';
  const showWalkTimesSetting =
    worksheetView === 'calendar' && Boolean(onShowWalkingTimesChange);
  const showExport = controlsMode === 'full';
  const showImport = controlsMode === 'full' && isExoticWorksheet;

  const [showImportRow, setShowImportRow] = useState(false);
  const [importTargetWorksheet, setImportTargetWorksheet] = useState(0);

  useEffect(() => {
    if (!isExoticWorksheet || !user) {
      setShowImportRow(false);
      setImportTargetWorksheet(0);
    }
  }, [isExoticWorksheet, user]);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  // Only your own worksheets have it, and the main one only once it has a
  // class (that's when it's saved)
  const viewedWorksheet = worksheets
    ?.get(viewedSeason)
    ?.get(viewedWorksheetNumber);
  const savedLockCustomColors = viewedWorksheet?.lockCustomColors ?? false;
  const [lockState, setLockState] = useState(savedLockCustomColors);

  const contextValue = useMemo(
    () => ({
      showLocation,
      showMissingLocationIcon,
      highlightBuilding,
      missingBuildingCodes,
      hideTooltipContext,
    }),
    [
      showLocation,
      showMissingLocationIcon,
      highlightBuilding,
      missingBuildingCodes,
      hideTooltipContext,
    ],
  );

  return (
    <div className={clsx(showControls && styles.listWithControls)}>
      {showControls && (
        <SurfaceComponent elevated className={styles.controlsContainer}>
          <div className="shadow-sm p-2">
            <ButtonGroup className="w-100">
              {showHideButton && !isReadonlyWorksheet && (
                <HideAllButton courses={courses} />
              )}

              {showSettings && (
                <OverlayTrigger
                  placement="top"
                  overlay={(props) => (
                    <Tooltip
                      id="worksheet-calendar-settings-tooltip"
                      {...props}
                    >
                      <span>Worksheet Settings</span>
                    </Tooltip>
                  )}
                >
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setLockState(savedLockCustomColors);
                      setSettingsModalOpen(true);
                    }}
                    variant="none"
                    className={clsx(styles.button, 'px-3 w-100')}
                    aria-label="Worksheet Settings"
                  >
                    <CiSettings className={clsx(styles.icon)} size={32} />
                  </Button>
                </OverlayTrigger>
              )}

              {showExport && <ExportDropdown />}

              {showImport && (
                <OverlayTrigger
                  placement="top"
                  overlay={(props) => (
                    <Tooltip id="worksheet-calendar-import-tooltip" {...props}>
                      <span>
                        {user
                          ? 'Import courses into your worksheet'
                          : 'Sign in to import courses into your worksheets'}
                      </span>
                    </Tooltip>
                  )}
                >
                  <Button
                    variant="none"
                    className={clsx(styles.button, 'px-3 w-100')}
                    aria-label="Import courses"
                    aria-expanded={showImportRow}
                    onClick={() => {
                      if (!user) {
                        toast.info('Sign in to import courses');
                        return;
                      }
                      setShowImportRow(!showImportRow);
                    }}
                  >
                    <TbCalendarUp
                      className={clsx(styles.icon, styles.calendarIcon)}
                      size={22}
                    />
                  </Button>
                </OverlayTrigger>
              )}
            </ButtonGroup>

            <ImportRow
              courses={courses}
              showImportRow={showImportRow}
              setShowImportRow={setShowImportRow}
              importTargetWorksheet={importTargetWorksheet}
              setImportTargetWorksheet={setImportTargetWorksheet}
            />
          </div>
        </SurfaceComponent>
      )}

      <SurfaceComponent className={styles.courseList}>
        <WorksheetCalendarListContext.Provider value={contextValue}>
          {courses.length > 0 ? (
            <ListGroup variant="flush">
              {courses.map((course) => (
                <WorksheetCalendarListItem
                  key={viewedSeason + course.crn}
                  listing={course.listing}
                  color={course.color}
                  hidden={course.hidden ?? false}
                />
              ))}
            </ListGroup>
          ) : (
            <NoCourses />
          )}
        </WorksheetCalendarListContext.Provider>
      </SurfaceComponent>

      <WorksheetSettingsModal
        show={settingsModalOpen}
        onHide={() => setSettingsModalOpen(false)}
        courses={courses}
        hasViewedWorksheet={Boolean(viewedWorksheet)}
        lockState={lockState}
        setLockState={setLockState}
        savedLockCustomColors={savedLockCustomColors}
        showWalkTimesSetting={showWalkTimesSetting}
        showWalkingTimes={showWalkingTimes}
        onShowWalkingTimesChange={onShowWalkingTimesChange}
      />
    </div>
  );
}

export default WorksheetCalendarList;
