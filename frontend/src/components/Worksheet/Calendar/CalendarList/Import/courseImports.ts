import type { Crn, Season } from '../../../../../queries/graphql-types';
import type { WorksheetCourse } from '../../../../../slices/WorksheetSlice';

type CourseImportAction = {
  season: Season;
  crn: Crn;
  worksheetNumber: number;
  action: 'add';
  color: string;
  colorIndex: number | null;
  hidden: boolean;
};

export function buildCourseImports(
  currentCourses: readonly WorksheetCourse[],
  targetSeason: Season,
  targetWorksheetNumber: number,
  targetWorksheet: { courses: { crn: Crn }[] } | undefined,
): CourseImportAction[] {
  const actions: CourseImportAction[] = [];

  for (const course of currentCourses) {
    if (
      targetWorksheet &&
      targetWorksheet.courses.some((c) => c.crn === course.listing.crn)
    )
      continue;

    actions.push({
      season: targetSeason,
      crn: course.listing.crn,
      worksheetNumber: targetWorksheetNumber,
      action: 'add',
      color: course.color,
      colorIndex: course.colorIndex,
      hidden: course.hidden ?? false,
    });
  }

  return actions;
}
