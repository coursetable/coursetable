import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import {
  applyColorDraft,
  applyThemeEdit,
  getWorksheetTheme,
} from '../utilities/colorTheme';

/**
 * The viewed worksheet's courses with color picker temporary draft applied.
 * Does not include temporarily unhidden courses from hover
 */
export function useWorksheetCourses() {
  const { courses, colorThemes, savedThemeId, lockCustomColors, crn, draft } =
    useStore(
      useShallow((state) => ({
        courses: state.courses,
        colorThemes: state.colorThemes,
        savedThemeId: state.worksheets
          ?.get(state.viewedSeason)
          ?.get(state.viewedWorksheetNumber)?.colorThemeId,
        lockCustomColors:
          state.worksheets
            ?.get(state.viewedSeason)
            ?.get(state.viewedWorksheetNumber)?.lockCustomColors ?? false,
        crn: state.openColorPickerEvent?.listing.crn,
        draft: state.colorPickerDraft,
      })),
    );

  const selectedTheme = getWorksheetTheme(
    colorThemes,
    draft.themeId ?? savedThemeId,
  );
  const themeChanged =
    selectedTheme.id !== getWorksheetTheme(colorThemes, savedThemeId).id;

  // Draft colors applied to courses so Calendar can hot preview
  // color picker changes
  const toSave = useMemo(
    () =>
      crn === undefined
        ? courses
        : applyColorDraft(courses, crn, draft.picked, selectedTheme, {
            themeChanged,
            randomized: draft.randomized,
            lockCustomColors,
          }),
    [
      courses,
      crn,
      draft.picked,
      selectedTheme,
      themeChanged,
      draft.randomized,
      lockCustomColors,
    ],
  );

  const edit =
    draft.editedTheme?.id === selectedTheme.id ? draft.editedTheme : undefined;
  const previewCourses = useMemo(
    () => (edit ? applyThemeEdit(toSave, edit.colors) : toSave),
    [toSave, edit],
  );

  return {
    courses: previewCourses,
    toSave,
    picked: draft.picked,
    lockCustomColors,
    theme: edit
      ? { ...selectedTheme, colors: [...edit.colors] }
      : selectedTheme,
    themeChanged,
  };
}
