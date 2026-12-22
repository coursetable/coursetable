import { classicColors } from './constants';
import type { ColorTheme } from '../queries/api/colorThemes';
import type { Crn } from '../queries/graphql-types';

// Stands in for the user's Classic until their themes load, and for worksheets
// that aren't theirs (e.g. imported ones)
export const fallbackTheme: ColorTheme = {
  id: 0,
  name: 'Classic',
  colors: classicColors,
  isDefault: true,
};

// A worksheet without a theme (or whose theme was deleted) uses the default
export function getWorksheetTheme(
  themes: readonly ColorTheme[] | undefined,
  colorThemeId: number | null | undefined,
): ColorTheme {
  return (
    themes?.find((theme) => theme.id === colorThemeId) ??
    themes?.find((theme) => theme.isDefault) ??
    fallbackTheme
  );
}

export function randomThemeColor(theme: ColorTheme) {
  const colorIndex = Math.floor(Math.random() * theme.colors.length);
  return { color: theme.colors[colorIndex]!, colorIndex };
}

export type CourseColor = { color: string; colorIndex: number | null };

// A random slot for each course, dealt from a shuffled deck so up to a
// theme's worth of courses don't repeat a color
export function randomSlots(
  crns: readonly Crn[],
  slotCount: number,
): Map<Crn, number> {
  const deck = Array.from({ length: slotCount }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return new Map(crns.map((crn, i) => [crn, deck[i % slotCount]!]));
}

/**
 * Gives every course the theme's color for its slot. A custom color gets a
 * slot picked by CRN: arbitrary, but stable, so previews don't reshuffle on
 * every change. The API picks the same way.
 */
export function applyTheme<T extends CourseColor & { crn: Crn }>(
  courses: readonly T[],
  theme: ColorTheme,
  // The worksheet setting: custom colors stay as they are
  lockCustomColors = false,
): T[] {
  return courses.map((course) => {
    if (lockCustomColors && course.colorIndex === null) return course;
    const colorIndex = course.colorIndex ?? course.crn % theme.colors.length;
    return { ...course, color: theme.colors[colorIndex]!, colorIndex };
  });
}

// Courses on the theme's colors take its new colors; custom colors stay
export function applyThemeEdit<T extends CourseColor>(
  courses: readonly T[],
  colors: readonly string[],
): T[] {
  return courses.map((course) =>
    course.colorIndex === null
      ? course
      : { ...course, color: colors[course.colorIndex]! },
  );
}

// The entries of `after` whose color differs from the same course in `before`
export function changedColors<T extends CourseColor & { crn: Crn }>(
  before: readonly CourseColor[],
  after: readonly T[],
) {
  return after.flatMap(({ crn, color, colorIndex }, i) =>
    color === before[i]!.color && colorIndex === before[i]!.colorIndex
      ? []
      : { crn, color, colorIndex },
  );
}

/**
 * Courses as the color picker would save them. Changing the theme or
 * randomizing recolors every course; otherwise only the picked course
 * changes, so a stored color is never rewritten for no reason.
 */
export function applyColorDraft<T extends CourseColor & { crn: Crn }>(
  courses: readonly T[],
  crn: Crn,
  picked: CourseColor | undefined,
  theme: ColorTheme,
  {
    themeChanged,
    randomized,
    lockCustomColors = false,
  }: {
    readonly themeChanged: boolean;
    readonly randomized?: ReadonlyMap<Crn, number> | undefined;
    readonly lockCustomColors?: boolean;
  },
): T[] {
  const slotted = randomized
    ? courses.map((course) =>
        lockCustomColors && course.colorIndex === null
          ? course
          : {
              ...course,
              colorIndex: randomized.get(course.crn) ?? course.colorIndex,
            },
      )
    : courses;
  const recolored =
    themeChanged || randomized
      ? applyTheme(slotted, theme, lockCustomColors)
      : slotted;
  return recolored.map((course) => {
    if (course.crn !== crn || !picked) return course;
    // A preset follows the theme; a custom color stays as picked
    const color =
      picked.colorIndex === null
        ? picked.color
        : theme.colors[picked.colorIndex]!;
    return { ...course, color, colorIndex: picked.colorIndex };
  });
}
