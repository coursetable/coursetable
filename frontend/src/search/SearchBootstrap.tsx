import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import debounce from 'lodash.debounce';
import { useShallow } from 'zustand/react/shallow';
import {
  applyBooleanAttributes,
  applyIntersectableFilter,
} from './filtering/filterPredicates';
import { searchMatchQuality } from './filtering/searchTextMatch';
import { useQuistPredicate } from './filtering/useQuistPredicate';
import { defaultFilters } from './searchConstants';
import type { Option } from './searchTypes';
import { useSearchUrlHydration } from './url/useSearchUrlHydration';
import { useSearchUrlSync } from './url/useSearchUrlSync';
import { useFilterState } from './useFilterState';
import { seasons } from '../data/catalogSeasons';
import { useCourseData, useWorksheetInfo } from '../hooks/useFerry';
import type { CatalogListing } from '../queries/api/catalog';
import type { Season } from '../queries/graphql-types';
import { useStore } from '../store';
import { weekdays } from '../utilities/constants';
import {
  isInWorksheet,
  checkConflict,
  getPersonalBlockConflicts,
  getEnrolled,
  getNumFriends,
  getOverallRatings,
  getWorkloadRatings,
  getProfessorRatings,
  isSectionFull,
  sortCourses,
  toRangeTime,
} from '../utilities/course';

export function SearchBootstrap({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const { clearPendingHydration, pendingHydrationRef } =
    useSearchUrlHydration();
  useSearchUrlSync(pendingHydrationRef, clearPendingHydration);

  const searchText = useFilterState('searchText');
  const selectSubjects = useFilterState('selectSubjects');
  const selectSkillsAreas = useFilterState('selectSkillsAreas');
  const overallBounds = useFilterState('overallBounds');
  const workloadBounds = useFilterState('workloadBounds');
  const professorBounds = useFilterState('professorBounds');
  const selectSeasons = useFilterState('selectSeasons');
  const selectDays = useFilterState('selectDays');
  const timeBounds = useFilterState('timeBounds');
  const enrollBounds = useFilterState('enrollBounds');
  const numBounds = useFilterState('numBounds');
  const selectSchools = useFilterState('selectSchools');
  const selectCredits = useFilterState('selectCredits');
  const selectBuilding = useFilterState('selectBuilding');
  const selectCourseInfoAttributes = useFilterState(
    'selectCourseInfoAttributes',
  );
  const searchDescription = useFilterState('searchDescription');
  const enableQuist = useFilterState('enableQuist');
  const hideCancelled = useFilterState('hideCancelled');
  const hideFull = useFilterState('hideFull');
  const hideConflicting = useFilterState('hideConflicting');
  const includeAttributes = useFilterState('includeAttributes');
  const excludeAttributes = useFilterState('excludeAttributes');

  const selectSortBy = useFilterState('selectSortBy');
  const sortOrder = useFilterState('sortOrder');

  const intersectingFilters = useFilterState('intersectingFilters');

  const setSearchData = useStore((s) => s.setSearchData);
  const searchData = useStore((s) => s.searchData);
  const searchFilters = useStore((s) => s.searchFilters);
  const searchTimingStartMs = useStore((s) => s.searchTimingStartMs);

  const {
    worksheets,
    friends,
    sameCourseIdToCrns,
    getRelevantWorksheetNumber,
  } = useStore(
    useShallow((state) => ({
      worksheets: state.worksheets,
      friends: state.friends,
      sameCourseIdToCrns: state.sameCourseIdToCrns,
      getRelevantWorksheetNumber: state.getRelevantWorksheetNumber,
    })),
  );

  const numFriends = useMemo(() => {
    if (!friends) return {};
    return getNumFriends(friends, sameCourseIdToCrns);
  }, [friends, sameCourseIdToCrns]);

  const processedSearchText = useMemo(
    () =>
      searchText.value
        .split(/\s+/u)
        .filter(Boolean)
        .map((token: string) => token.toLowerCase()),
    [searchText.value],
  );
  const processedSkillsAreas = useMemo(
    () =>
      selectSkillsAreas.value.flatMap((x: Option) =>
        // Old courses only have 'L' label
        x.value === 'L' ? ['L', 'L1', 'L2', 'L3', 'L4', 'L5'] : x.value,
      ),
    [selectSkillsAreas.value],
  );
  const processedSeasons = useMemo(() => {
    if (selectSeasons.value.length === 0) {
      // Nothing selected, so default to all seasons.
      return seasons.slice(0, 15);
    }
    return selectSeasons.value.map((x: Option<Season>) => x.value);
  }, [selectSeasons.value]);

  const {
    loading: coursesLoading,
    courses: courseData,
    error: courseLoadError,
  } = useCourseData(processedSeasons);

  // If multiple seasons are queried, the season is indicated
  const multiSeasons = processedSeasons.length !== 1;

  const { data: worksheetInfo } = useWorksheetInfo(
    worksheets,
    processedSeasons,
    getRelevantWorksheetNumber,
  );

  const quistPredicate = useQuistPredicate({
    searchText,
    enableQuist,
    searchDescription,
    worksheetInfo,
    getRelevantWorksheetNumber,
    worksheets,
  });

  const searchDataPredictate = useCallback(
    (processedSearchTextParam: typeof processedSearchText) => {
      const listings = processedSeasons.flatMap((seasonCode: Season) => {
        const data = courseData[seasonCode]?.data;
        if (!data) return [];
        return [...data.values()];
      });

      const qualityMap = new Map<CatalogListing, number>();
      const rankByMatch =
        processedSearchTextParam.length > 0 &&
        selectSortBy.value.value === defaultFilters.selectSortBy.value &&
        sortOrder.value === defaultFilters.sortOrder;
      const filtered = listings.filter((listing: CatalogListing) => {
        // For empty bounds, don't apply filters at all to include no ratings
        if (overallBounds.isNonEmpty) {
          const overall = getOverallRatings(listing.course, 'stat');
          if (overall === null) return false;
          const rounded = Math.round(overall * 10) / 10;
          if (
            rounded < overallBounds.value[0] ||
            rounded > overallBounds.value[1]
          )
            return false;
        }

        if (workloadBounds.isNonEmpty) {
          const workload = getWorkloadRatings(listing.course, 'stat');
          if (workload === null) return false;
          const rounded = Math.round(workload * 10) / 10;
          if (
            rounded < workloadBounds.value[0] ||
            rounded > workloadBounds.value[1]
          )
            return false;
        }

        if (professorBounds.isNonEmpty) {
          const professorRate = getProfessorRatings(listing.course, 'stat');
          if (professorRate === null) return false;
          const rounded = Math.round(professorRate * 10) / 10;
          if (
            rounded < professorBounds.value[0] ||
            rounded > professorBounds.value[1]
          )
            return false;
        }

        if (timeBounds.isNonEmpty) {
          if (
            !listing.course.course_meetings.some(
              (session) =>
                toRangeTime(session.start_time) >= timeBounds.value[0] &&
                toRangeTime(session.end_time) <= timeBounds.value[1],
            )
          )
            return false;
        }

        if (enrollBounds.isNonEmpty) {
          const enrollment = getEnrolled(listing.course, 'stat');
          if (
            enrollment === null ||
            enrollment < enrollBounds.value[0] ||
            enrollment > enrollBounds.value[1]
          )
            return false;
        }

        if (numBounds.isNonEmpty) {
          const numString = listing.number.replace(/\D/gu, '');

          let number = Number(numString);
          if (numString.length === 3) number *= 10;

          if (
            number < numBounds.value[0] ||
            (numBounds.value[1] < 10000 && number > numBounds.value[1])
          )
            return false;
        }

        if (hideCancelled.value && listing.course.extra_info !== 'ACTIVE')
          return false;

        if (hideFull.value && isSectionFull(listing)) return false;

        if (
          hideConflicting.value &&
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
                ?.get(getRelevantWorksheetNumber(listing.course.season_code))
                ?.personalBlocks,
              listing,
            ).length > 0)
        )
          return false;

        if (selectSubjects.value.length !== 0) {
          // Never show a course that doesn't contain any of the selected
          // subjects, even when it has a cross listing that does
          // TODO: we don't need this once we group cross-listings
          if (
            !selectSubjects.value.some(
              (option: Option) => listing.subject === option.value,
            )
          )
            return false;
          if (
            !applyIntersectableFilter(
              selectSubjects.value.map((option: Option) => option.value),
              listing.course.listings.map((l) => l.course_code.split(' ')[0]!),
              intersectingFilters.value.includes('selectSubjects'),
            )
          )
            return false;
        }

        if (selectDays.value.length !== 0) {
          const days = listing.course.course_meetings.flatMap((session) =>
            Object.values(weekdays).filter(
              (day) => session.days_of_week & (1 << day),
            ),
          );
          if (
            !applyIntersectableFilter(
              selectDays.value.map((option: Option<number>) => option.value),
              days,
              intersectingFilters.value.includes('selectDays'),
            )
          )
            return false;
        }

        if (processedSkillsAreas.length !== 0) {
          const listingSkillsAreas = [
            ...listing.course.areas,
            ...listing.course.skills,
          ];
          if (
            !applyIntersectableFilter(
              processedSkillsAreas,
              listingSkillsAreas,
              intersectingFilters.value.includes('selectSkillsAreas'),
            )
          )
            return false;
        }

        if (
          selectCredits.value.length !== 0 &&
          listing.course.credits !== null &&
          !selectCredits.value.some(
            (option: Option<number>) => option.value === listing.course.credits,
          )
        )
          return false;

        if (
          selectBuilding.value.length !== 0 &&
          !selectBuilding.value.some((option) =>
            listing.course.course_meetings.some(
              (m) => m.location?.building.code === option.value,
            ),
          )
        )
          return false;

        if (
          selectCourseInfoAttributes.value.length !== 0 &&
          !applyIntersectableFilter(
            selectCourseInfoAttributes.value.map(
              (option: Option) => option.value,
            ),
            listing.course.course_flags.map((f) => f.flag.flag_text),
            intersectingFilters.value.includes('selectCourseInfoAttributes'),
          )
        )
          return false;

        if (selectSchools.value.length !== 0) {
          // Same as selectSubjects
          if (
            !selectSchools.value.some(
              (option: Option) => listing.school === option.value,
            )
          )
            return false;
          if (
            !applyIntersectableFilter(
              selectSchools.value.map((option: Option) => option.value),
              listing.course.listings
                .map((l) => l.school)
                .filter((x) => x.length > 0),
              intersectingFilters.value.includes('selectSchools'),
            )
          )
            return false;
        }

        if (
          !applyBooleanAttributes(
            listing,
            includeAttributes.value,
            excludeAttributes.value,
          )
        )
          return false;

        if (quistPredicate) return quistPredicate(listing);
        // Handle search text. Each token must match something.
        const quality = searchMatchQuality(listing, processedSearchTextParam, {
          searchDescription: searchDescription.value,
        });
        if (rankByMatch && quality > 0) qualityMap.set(listing, quality);
        return quality > 0;
      });
      // Apply sorting order, ranking by match quality under the default sort.
      setSearchData(
        sortCourses(
          filtered,
          { key: selectSortBy.value.value, type: sortOrder.value },
          numFriends,
          qualityMap.size > 0 ? qualityMap : undefined,
        ),
      );
    },
    [
      processedSeasons,
      selectSortBy.value.value,
      sortOrder.value,
      numFriends,
      courseData,
      overallBounds,
      workloadBounds,
      professorBounds,
      timeBounds,
      enrollBounds,
      numBounds,
      hideCancelled.value,
      hideFull.value,
      hideConflicting.value,
      getRelevantWorksheetNumber,
      worksheets,
      worksheetInfo,
      includeAttributes.value,
      excludeAttributes.value,
      selectSubjects.value,
      selectDays.value,
      processedSkillsAreas,
      selectCredits.value,
      selectCourseInfoAttributes.value,
      selectSchools.value,
      quistPredicate,
      searchDescription.value,
      intersectingFilters.value,
      selectBuilding.value,
      setSearchData,
    ],
  );

  const searchDataPredicateDebounced = useMemo(
    () =>
      debounce(searchDataPredictate, 300, {
        leading: true,
        trailing: true,
      }),
    [searchDataPredictate],
  );

  // Filtered and sorted courses
  useEffect(() => {
    if (coursesLoading || courseLoadError) return;
    searchDataPredicateDebounced(processedSearchText);
  }, [
    searchDataPredicateDebounced,
    coursesLoading,
    courseLoadError,
    processedSearchText,
  ]);

  useLayoutEffect(() => {
    useStore.getState().setSearchNumFriends(numFriends);
  }, [numFriends]);

  useLayoutEffect(() => {
    useStore.getState().setSearchMultiSeasons(multiSeasons);
  }, [multiSeasons]);

  useLayoutEffect(() => {
    useStore.getState().setSearchCoursesLoading(coursesLoading);
  }, [coursesLoading]);

  // TODO this is not an effect
  useEffect(() => {
    if (!coursesLoading) {
      const durInSecs = Math.abs(Date.now() - searchTimingStartMs) / 1000;
      useStore.getState().setSearchDuration(durInSecs);
    }
  }, [searchFilters, coursesLoading, searchData, searchTimingStartMs]);

  return <>{children}</>;
}
