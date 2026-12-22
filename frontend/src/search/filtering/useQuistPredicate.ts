import { useMemo } from 'react';
import * as Sentry from '@sentry/react';
import { buildEvaluator } from 'quist';
import type { CatalogListing } from '../../queries/api/catalog';
import type { Store } from '../../store';
import type { WorksheetCourse } from '../../types/worksheetCourse';
import {
  isInWorksheet,
  checkConflict,
  getPersonalBlockConflicts,
  getEnrolled,
  getOverallRatings,
  getWorkloadRatings,
  getProfessorRatings,
  isGraduate,
  isDiscussionSection,
  toLocationsSummary,
  toWeekdayStrings,
} from '../../utilities/course';
import type { FilterHandle } from '../searchTypes';

const targetTypes = {
  categorical: new Set([
    'school',
    'season',
    'type',
    'subject',
    'course-code',
  ] as const),
  numeric: new Set([
    'rating',
    'workload',
    'professor-rating',
    'number',
    'enrollment',
    'credits',
  ] as const),
  set: new Set([
    'skills',
    'areas',
    'days',
    'info-attributes',
    'subjects',
    'professor-names',
    'building-codes',
    'listings.subjects',
    'listings.course-codes',
    'listings.schools',
  ] as const),
  boolean: new Set([
    'cancelled',
    'conflicting',
    'grad',
    'discussion',
    'fysem',
    'colsem',
  ] as const),
  text: new Set([
    'title',
    'description',
    'location',
    'added',
    'last_modified',
  ] as const),
};

export function useQuistPredicate({
  searchText,
  enableQuist,
  searchDescription,
  worksheetInfo,
  getRelevantWorksheetNumber,
  worksheets,
}: {
  searchText: FilterHandle<'searchText'>;
  enableQuist: FilterHandle<'enableQuist'>;
  searchDescription: FilterHandle<'searchDescription'>;
  worksheetInfo: WorksheetCourse[];
  getRelevantWorksheetNumber: Store['getRelevantWorksheetNumber'];
  worksheets: Store['worksheets'];
}) {
  const queryEvaluator = useMemo(
    () =>
      buildEvaluator(targetTypes, (listing: CatalogListing, key) => {
        switch (key) {
          case 'added':
            return listing.course.time_added as string;
          case 'last_modified':
            return listing.course.last_updated as string;
          case 'rating':
            return getOverallRatings(listing.course, 'stat');
          case 'workload':
            return getWorkloadRatings(listing.course, 'stat');
          case 'professor-rating':
            return getProfessorRatings(listing.course, 'stat');
          case 'enrollment':
            return getEnrolled(listing.course, 'stat');
          case 'days':
            return toWeekdayStrings(
              listing.course.course_meetings.reduce(
                // Each days_of_week is a bitmask. Join them to get all days.
                (acc, m) => acc | m.days_of_week,
                0,
              ),
            );
          case 'info-attributes':
            return listing.course.course_flags.map((f) => f.flag.flag_text);
          case 'skills':
            return listing.course.skills.some((s) => s.startsWith('L'))
              ? [...listing.course.skills, 'L']
              : listing.course.skills;
          case 'subjects':
            return listing.course.listings.map(
              (l) => l.course_code.split(' ')[0],
            );
          case 'cancelled':
            return listing.course.extra_info !== 'ACTIVE';
          case 'conflicting':
            return (
              listing.course.course_meetings.length > 0 &&
              !isInWorksheet(
                listing,
                getRelevantWorksheetNumber(listing.course.season_code),
                worksheets,
              ) &&
              (checkConflict(worksheetInfo, listing).length > 0 ||
                getPersonalBlockConflicts(
                  worksheets
                    ?.get(listing.course.season_code)
                    ?.get(
                      getRelevantWorksheetNumber(listing.course.season_code),
                    )?.personalBlocks,
                  listing,
                ).length > 0)
            );
          case 'grad':
            return isGraduate(listing);
          case 'discussion':
            return isDiscussionSection(listing.course);
          case 'fysem':
            return listing.course.fysem;
          case 'colsem':
            return listing.course.colsem;
          case 'location':
            return toLocationsSummary(listing.course);
          case 'season':
            return listing.course.season_code;
          case 'professor-names':
            // "No processors" is displayed in catalog as "TBA"
            // so it seems easiest to make Quist reflect this reality, although
            // "TBA" is not a real value
            // TODO: we should make something like "professor-names:empty"
            if (!listing.course.course_professors.length) return ['TBA'];
            return listing.course.course_professors.map(
              (p) => p.professor.name,
            );
          case 'building-codes':
            return listing.course.course_meetings
              .map((m) => m.location?.building.code)
              .filter((x) => x !== undefined);
          case 'course-code':
            return listing.course_code;
          case 'type':
            return 'lecture'; // TODO: add other types like fysem, discussion, etc.
          case 'number': {
            const numString = listing.number.replace(/\D/gu, '');

            let number = Number(numString);
            if (numString.length === 3) number *= 10;

            return number;
          }
          case 'listings.subjects':
            return listing.course.listings.map((l) => l.subject);
          case 'listings.course-codes':
            return listing.course.listings.map((l) => l.course_code);
          case 'listings.schools':
            return listing.course.listings.map((l) => l.school);
          case 'subject':
          case 'school':
            return listing[key];
          case '*': {
            const base = `${listing.subject} ${listing.number} ${listing.course.title} ${listing.course.course_professors.map((p) => p.professor.name).join(' ')}`;
            if (searchDescription.value && listing.course.description)
              return `${base} ${listing.course.description}`;
            return base;
          }
          case 'title':
          case 'areas':
          case 'description':
          case 'credits':
          default:
            return listing.course[key];
        }
      }),
    [
      searchDescription.value,
      worksheetInfo,
      getRelevantWorksheetNumber,
      worksheets,
    ],
  );

  const quistPredicate = useMemo(() => {
    if (!enableQuist.value) return null;
    try {
      return queryEvaluator(searchText.value);
    } catch {
      Sentry.addBreadcrumb({
        category: 'quist',
        message: `Parsing quist query "${searchText.value}"`,
        level: 'info',
      });
      Sentry.captureException(new Error('Quist query failed to parse'));
      return null;
    }
  }, [enableQuist.value, queryEvaluator, searchText.value]);
  return quistPredicate;
}
