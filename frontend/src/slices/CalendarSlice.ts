import type { StateCreator } from 'zustand';
import type { Crn, Season } from '../queries/graphql-types';
import type { Store } from '../store';
import type { CourseRBCEvent } from '../utilities/calendar';
import type { CourseColor } from '../utilities/colorTheme';

// The color picker's unsaved changes, previewed on the worksheet until saved
type ColorPickerDraft = {
  readonly picked?: CourseColor | undefined;
  readonly themeId?: number | undefined;
  // From the randomize button: a slot for every course, custom ones included
  readonly randomized?: ReadonlyMap<Crn, number> | undefined;
  // Colors of a theme open in the theme editor, saved separately with it
  readonly editedTheme?:
    | { readonly id: number; readonly colors: readonly string[] }
    | undefined;
};

interface CalendarSliceState {
  openColorPickerEvent: CourseRBCEvent | null;
  colorPickerDraft: ColorPickerDraft;
  openWorksheetMoveEvent: CourseRBCEvent | null;
  isCalendarViewLocked: boolean;
  calendarLockStart: number;
  calendarLockEnd: number;
  isCalendarLockSettingsOpen: boolean;
  // Only has the seasons where the user changed the default
  finalsWeekends: { readonly [season: Season]: boolean };
}

interface CalendarSliceActions {
  setOpenColorPickerEvent: (value: CourseRBCEvent | null) => void;
  updateColorPickerDraft: (draft: ColorPickerDraft) => void;
  setOpenWorksheetMoveEvent: (value: CourseRBCEvent | null) => void;
  setCalendarViewLocked: (locked: boolean) => void;
  setCalendarLockRange: (start: number, end: number) => void;
  setCalendarLockSettingsOpen: (open: boolean) => void;
  setFinalsWeekends: (season: Season, show: boolean) => void;
}

export interface CalendarSlice
  extends CalendarSliceState, CalendarSliceActions {}

export const createCalendarSlice: StateCreator<Store, [], [], CalendarSlice> = (
  set,
) => ({
  openColorPickerEvent: null,
  colorPickerDraft: {},
  openWorksheetMoveEvent: null,
  isCalendarViewLocked: false,
  setOpenColorPickerEvent(value) {
    // Opening or closing the picker discards anything unsaved
    set({ openColorPickerEvent: value, colorPickerDraft: {} });
  },
  updateColorPickerDraft(draft) {
    set((state) => ({
      colorPickerDraft: { ...state.colorPickerDraft, ...draft },
    }));
  },
  setOpenWorksheetMoveEvent(value) {
    set({ openWorksheetMoveEvent: value });
  },
  setCalendarViewLocked(locked) {
    set({ isCalendarViewLocked: locked });
  },
  calendarLockStart: 8,
  calendarLockEnd: 18,
  isCalendarLockSettingsOpen: false,
  finalsWeekends: {},
  setCalendarLockRange(start, end) {
    set({ calendarLockStart: start, calendarLockEnd: end });
  },
  setCalendarLockSettingsOpen(open) {
    set({ isCalendarLockSettingsOpen: open });
  },
  setFinalsWeekends(season, show) {
    set((state) => ({
      finalsWeekends: { ...state.finalsWeekends, [season]: show },
    }));
  },
});
