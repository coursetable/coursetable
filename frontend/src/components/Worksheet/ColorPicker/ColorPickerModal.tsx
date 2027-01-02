import { useState } from 'react';
import clsx from 'clsx';
import { Modal, Button } from 'react-bootstrap';
import { useShallow } from 'zustand/react/shallow';
import ColorPickerPanel from './ColorPickerPanel';
import ColorPickerPreview from './ColorPickerPreview';
import ThemePanel from './ThemePanel';
import { useWorksheetCourses } from '../../../hooks/useWorksheetCourses';
import {
  updateWorksheetCourses,
  updateWorksheetMetadata,
} from '../../../queries/api/worksheets';
import { useStore } from '../../../store';
import {
  changedColors,
  fallbackTheme,
  randomSlots,
} from '../../../utilities/colorTheme';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

export function ColorPickerModal({
  onClose,
}: {
  readonly onClose: () => void;
}) {
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);
  const {
    viewedSeason,
    viewedWorksheetNumber,
    courses,
    colorThemes,
    openColorPickerEvent,
    updateColorPickerDraft,
  } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedWorksheetNumber: state.viewedWorksheetNumber,
      courses: state.courses,
      colorThemes: state.colorThemes,
      openColorPickerEvent: state.openColorPickerEvent,
      updateColorPickerDraft: state.updateColorPickerDraft,
    })),
  );
  // Unsaved changes live in the store so the worksheet behind can preview them
  const preview = useWorksheetCourses();
  const [themePanelOpen, setThemePanelOpen] = useState(false);

  if (!openColorPickerEvent) return null;

  const { crn } = openColorPickerEvent.listing;
  const { theme, themeChanged } = preview;
  const { color, colorIndex } = preview.courses.find((c) => c.crn === crn) ??
    preview.picked ?? { color: openColorPickerEvent.color, colorIndex: null };

  const handleClose = () => {
    setThemePanelOpen(false);
    // Also discards the draft
    onClose();
  };

  const closeThemePanel = () => {
    setThemePanelOpen(false);
    updateColorPickerDraft({ editedTheme: undefined });
  };

  const save = async () => {
    const changed = changedColors(courses, preview.toSave);
    const worksheet = {
      season: viewedSeason,
      worksheetNumber: viewedWorksheetNumber,
    };
    // Recoloring several courses (a theme change or randomizing) saves them
    // with the theme in one request
    const saved =
      themeChanged || changed.length > 1
        ? await updateWorksheetMetadata({
            action: 'setColorTheme',
            ...worksheet,
            colorThemeId: theme.id,
            // Every course we know of, so the API can tell which ones were
            // added elsewhere and still need recoloring
            courses: preview.toSave.map((c) => ({
              crn: c.crn,
              color: c.color,
              colorIndex: c.colorIndex,
            })),
          })
        : changed.length === 0 ||
          (await updateWorksheetCourses(
            changed.map((c) => ({
              action: 'update' as const,
              ...worksheet,
              ...c,
            })),
          ));
    if (!saved) return;
    if (themeChanged || changed.length > 0) await worksheetsRefresh();
    handleClose();
  };

  return (
    <Modal
      show
      onHide={handleClose}
      centered
      dialogClassName={clsx(
        styles.dialog,
        themePanelOpen && styles.themePanelShown,
      )}
    >
      <Modal.Header closeButton>
        <Modal.Title>Change color</Modal.Title>
      </Modal.Header>
      <Modal.Body className={styles.modalBody}>
        <ColorPickerPanel
          color={color}
          colorIndex={colorIndex}
          onPick={(picked) => updateColorPickerDraft({ picked })}
          presetColors={theme.colors}
          themeName={theme.name}
          themePanelOpen={themePanelOpen}
          onRandomize={() =>
            updateColorPickerDraft({
              // Locked custom colors keep their color, so they don't take a
              // slot from the deck
              randomized: randomSlots(
                courses
                  .filter(
                    (c) => !(preview.lockCustomColors && c.colorIndex === null),
                  )
                  .map((c) => c.crn),
                theme.colors.length,
              ),
              // The open course is randomized too
              picked: undefined,
            })
          }
          onToggleThemePanel={() => {
            if (themePanelOpen) closeThemePanel();
            else setThemePanelOpen(true);
          }}
        />
        <ColorPickerPreview event={openColorPickerEvent} color={color} />
      </Modal.Body>
      <Modal.Footer>
        <button
          type="button"
          className={styles.textButton}
          onClick={handleClose}
        >
          Cancel
        </button>
        <Button variant="primary" onClick={save}>
          Save
        </Button>
      </Modal.Footer>
      {themePanelOpen && (
        <ThemePanel
          themes={colorThemes ?? [fallbackTheme]}
          selectedTheme={theme}
          // A new theme recolors every course, so a custom color picked
          // before it is dropped too (unless the worksheet locks them)
          onSelect={(themeId) =>
            updateColorPickerDraft({
              themeId,
              picked:
                preview.picked?.colorIndex === null && !preview.lockCustomColors
                  ? undefined
                  : preview.picked,
            })
          }
          onClose={closeThemePanel}
        />
      )}
    </Modal>
  );
}
