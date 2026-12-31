import { useEffect, useState } from 'react';
import {
  Button,
  Form,
  Modal,
  OverlayTrigger,
  Spinner,
  Tooltip,
} from 'react-bootstrap';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';

import ClearAllModal from './ClearAllModal';
import ResetColorsModal from './ResetColorsModal';
import {
  updateWorksheetCourses,
  updateWorksheetMetadata,
} from '../../../../../queries/api/worksheets';
import type { WorksheetCourse } from '../../../../../slices/WorksheetSlice';
import { useStore } from '../../../../../store';
import { applyTheme, changedColors } from '../../../../../utilities/colorTheme';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetCalendarList components.
import styles from '../WorksheetCalendarList.module.css';

function WorksheetSettingsModal({
  show,
  onHide,
  courses,
  hasViewedWorksheet,
  lockState,
  setLockState,
  savedLockCustomColors,
  showWalkTimesSetting,
  showWalkingTimes,
  onShowWalkingTimesChange,
}: {
  readonly show: boolean;
  readonly onHide: () => void;
  readonly courses: readonly WorksheetCourse[];
  readonly hasViewedWorksheet: boolean;
  readonly lockState: boolean;
  readonly setLockState: (lock: boolean) => void;
  readonly savedLockCustomColors: boolean;
  readonly showWalkTimesSetting: boolean;
  readonly showWalkingTimes: boolean;
  readonly onShowWalkingTimesChange?: (checked: boolean) => void;
}) {
  const {
    viewedSeason,
    viewedWorksheetNumber,
    isViewedWorksheetPrivate,
    colorThemes,
  } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedWorksheetNumber: state.viewedWorksheetNumber,
      isViewedWorksheetPrivate:
        state.worksheetMemo.getIsViewedWorksheetPrivate(state),
      colorThemes: state.colorThemes,
    })),
  );
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);

  const [privateState, setPrivateState] = useState(isViewedWorksheetPrivate);
  const [updatingWSState, setUpdatingWSState] = useState(false);

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const [resetColorsModalOpen, setResetColorsModalOpen] = useState(false);
  const [resettingColors, setResettingColors] = useState(false);
  const classicTheme = colorThemes?.find((theme) => theme.isDefault);

  useEffect(() => {
    setPrivateState(isViewedWorksheetPrivate);
  }, [isViewedWorksheetPrivate]);

  const handleClearAll = async () => {
    if (courses.length === 0) return;
    const courseCount = courses.length;

    const actions = courses.map((course) => ({
      action: 'remove' as const,
      season: viewedSeason,
      crn: course.listing.crn,
      worksheetNumber: viewedWorksheetNumber,
    }));

    setClearing(true);
    try {
      await updateWorksheetCourses(actions);
      await worksheetsRefresh();
      setClearModalOpen(false);

      toast.success(
        courseCount === 1
          ? 'Removed class from worksheet'
          : `Removed all ${courseCount} classes from worksheet`,
      );
    } finally {
      setClearing(false);
    }
  };

  const handleResetColors = async () => {
    if (!classicTheme) return;
    const changed = changedColors(
      courses,
      applyTheme(courses, classicTheme, savedLockCustomColors),
    );

    setResettingColors(true);
    try {
      // Saves the theme and colors together
      const saved = await updateWorksheetMetadata({
        action: 'setColorTheme',
        season: viewedSeason,
        worksheetNumber: viewedWorksheetNumber,
        colorThemeId: classicTheme.id,
        courses: changed,
      });
      if (!saved) return;
      await worksheetsRefresh();
      setResetColorsModalOpen(false);
      toast.success('Reset colors to Classic');
    } finally {
      setResettingColors(false);
    }
  };

  return (
    <>
      <Modal show={show} onHide={onHide} centered>
        <Modal.Header closeButton>
          <Modal.Title>Worksheet Settings</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form>
            {viewedWorksheetNumber === 0 ? (
              <OverlayTrigger
                placement="right"
                overlay={
                  <Tooltip id="worksheet-settings-private-disabled-tooltip">
                    Your main worksheet must always be public.
                  </Tooltip>
                }
              >
                <span style={{ display: 'inline-block' }}>
                  <Form.Check
                    type="switch"
                    id="private-worksheet-switch"
                    label="Private Worksheet"
                    checked={false}
                    disabled
                  />
                </span>
              </OverlayTrigger>
            ) : (
              <Form.Check
                type="switch"
                id="private-worksheet-switch"
                label="Private Worksheet"
                checked={privateState}
                onChange={() => setPrivateState(!privateState)}
              />
            )}
            {showWalkTimesSetting && (
              <Form.Check
                type="switch"
                id="show-walk-times-switch"
                className="mt-3"
                label={
                  <span className={styles.walkTimesLabel}>
                    Show walk times
                    <span className={styles.betaPill}>Beta</span>
                  </span>
                }
                checked={showWalkingTimes}
                onChange={(event) =>
                  onShowWalkingTimesChange?.(event.currentTarget.checked)
                }
              />
            )}
            {hasViewedWorksheet && (
              <Form.Check
                type="switch"
                id="lock-custom-colors-switch"
                className="mt-3"
                label={
                  <>
                    Lock custom colors
                    <p className="text-muted small mb-0">
                      Changing or editing themes won't recolor classes with
                      custom colors
                    </p>
                  </>
                }
                checked={lockState}
                onChange={(event) => setLockState(event.currentTarget.checked)}
              />
            )}

            {courses.length > 0 && classicTheme && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setResetColorsModalOpen(true)}
                  disabled={resettingColors}
                  className={styles.clearAllButton}
                >
                  <strong>Reset Colors</strong>
                  <p className="text-muted small mb-0">
                    {savedLockCustomColors
                      ? 'Switch this worksheet to Classic, except custom colors'
                      : 'Switch this worksheet and all its classes to Classic'}
                  </p>
                </button>
              </div>
            )}
            {courses.length > 0 && (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setClearModalOpen(true)}
                  disabled={clearing}
                  className={styles.clearAllButton}
                >
                  <strong>Clear All Classes</strong>
                  <p className="text-muted small mb-0">
                    {courses.length === 1
                      ? 'Remove this class from this worksheet'
                      : `Remove all ${courses.length} classes from this worksheet`}
                  </p>
                </button>
              </div>
            )}
          </Form>
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setUpdatingWSState(true);
              (async () => {
                if (privateState !== isViewedWorksheetPrivate) {
                  await updateWorksheetMetadata({
                    season: viewedSeason,
                    action: 'setPrivate',
                    worksheetNumber: viewedWorksheetNumber,
                    private: privateState,
                  });
                }
                if (lockState !== savedLockCustomColors) {
                  await updateWorksheetMetadata({
                    season: viewedSeason,
                    action: 'setLockCustomColors',
                    worksheetNumber: viewedWorksheetNumber,
                    lockCustomColors: lockState,
                  });
                }
                await worksheetsRefresh();
              })()
                .then(() => {
                  setUpdatingWSState(false);
                  onHide();
                })
                .catch(() => {
                  setUpdatingWSState(false);
                });
            }}
            disabled={
              (privateState === isViewedWorksheetPrivate &&
                lockState === savedLockCustomColors) ||
              updatingWSState
            }
            style={{ minWidth: '4rem' }}
          >
            {updatingWSState ? (
              <div className="ms-auto">
                <Spinner size="sm" />
              </div>
            ) : (
              'Save'
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      <ResetColorsModal
        show={resetColorsModalOpen}
        busy={resettingColors}
        savedLockCustomColors={savedLockCustomColors}
        onClose={() => setResetColorsModalOpen(false)}
        onConfirm={handleResetColors}
      />

      <ClearAllModal
        show={clearModalOpen}
        busy={clearing}
        courseCount={courses.length}
        onClose={() => setClearModalOpen(false)}
        onConfirm={handleClearAll}
      />
    </>
  );
}

export default WorksheetSettingsModal;
