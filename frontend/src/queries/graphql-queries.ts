import * as Types from '../generated/graphql-types';

import { gql } from '@apollo/client';
import * as Apollo from '@apollo/client';
const defaultOptions = {} as const;
export const CourseModalPrefetchCourseDataFragmentDoc = gql`
  fragment CourseModalPrefetchCourseData on courses {
    season_code
    section
    title
    skills
    areas
    extra_info
    description
    same_course_id
    primary_crn
    listings {
      crn
      course_code
      section_full
    }
    course_professors {
      professor {
        professor_id
      }
    }
    course_meetings {
      days_of_week
      start_time
      end_time
    }
    evaluation_statistic @include(if: $hasEvals) {
      responses
    }
  }
`;
export const CourseModalPrefetchListingDataFragmentDoc = gql`
  fragment CourseModalPrefetchListingData on listings {
    crn
    course_code
    section_full
    course {
      ...CourseModalPrefetchCourseData
    }
  }
  ${CourseModalPrefetchCourseDataFragmentDoc}
`;
export const CourseModalOverviewDataDocument = gql`
  query CourseModalOverviewData(
    $listingId: Int!
    $sameCourseId: Int!
    $hasEvals: Boolean!
  ) {
    self: listings_by_pk(listing_id: $listingId) {
      course {
        description
        requirements
        syllabus_url
        course_home_url
        section
        course_professors {
          professor {
            professor_id
            name
            average_rating @include(if: $hasEvals)
          }
        }
        course_meetings {
          days_of_week
          start_time
          end_time
          location @include(if: $hasEvals) {
            room
            building {
              code
              building_name
              url
            }
          }
        }
        course_flags {
          flag {
            flag_text
          }
        }
        evaluation_statistic @include(if: $hasEvals) {
          enrolled
        }
        last_enrollment @include(if: $hasEvals)
        last_enrollment_same_professors @include(if: $hasEvals)
        average_rating @include(if: $hasEvals)
        average_rating_same_professors @include(if: $hasEvals)
        average_workload @include(if: $hasEvals)
        average_workload_same_professors @include(if: $hasEvals)
        average_professor_rating @include(if: $hasEvals)
        credits
        classnotes
        regnotes
        rp_attr
        final_exam
        time_added
        last_updated
        same_course_id
      }
      school
      season_code
      crn
      course_code
    }
    sameCourse: courses(where: { same_course_id: { _eq: $sameCourseId } }) {
      ...CourseModalPrefetchCourseData
      average_professor_rating @include(if: $hasEvals)
      evaluation_statistic @include(if: $hasEvals) {
        avg_workload
        avg_rating
      }
      course_professors {
        professor {
          name
          average_rating @include(if: $hasEvals)
        }
      }
      course_id
      syllabus_url
      course_home_url
    }
  }
  ${CourseModalPrefetchCourseDataFragmentDoc}
`;

/**
 * __useCourseModalOverviewDataQuery__
 *
 * To run a query within a React component, call `useCourseModalOverviewDataQuery` and pass it any options that fit your needs.
 * When your component renders, `useCourseModalOverviewDataQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCourseModalOverviewDataQuery({
 *   variables: {
 *      listingId: // value for 'listingId'
 *      sameCourseId: // value for 'sameCourseId'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function useCourseModalOverviewDataQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  > &
    (
      | {
          variables: Types.CourseModalOverviewDataQueryVariables;
          skip?: boolean;
        }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  >(CourseModalOverviewDataDocument, options);
}
export function useCourseModalOverviewDataLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  >(CourseModalOverviewDataDocument, options);
}
// @ts-ignore
export function useCourseModalOverviewDataSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseModalOverviewDataQuery,
  Types.CourseModalOverviewDataQueryVariables
>;
export function useCourseModalOverviewDataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseModalOverviewDataQuery,
        Types.CourseModalOverviewDataQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseModalOverviewDataQuery | undefined,
  Types.CourseModalOverviewDataQueryVariables
>;
export function useCourseModalOverviewDataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseModalOverviewDataQuery,
        Types.CourseModalOverviewDataQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.CourseModalOverviewDataQuery,
    Types.CourseModalOverviewDataQueryVariables
  >(CourseModalOverviewDataDocument, options);
}
export type CourseModalOverviewDataQueryHookResult = ReturnType<
  typeof useCourseModalOverviewDataQuery
>;
export type CourseModalOverviewDataLazyQueryHookResult = ReturnType<
  typeof useCourseModalOverviewDataLazyQuery
>;
export type CourseModalOverviewDataSuspenseQueryHookResult = ReturnType<
  typeof useCourseModalOverviewDataSuspenseQuery
>;
export type CourseModalOverviewDataQueryResult = Apollo.QueryResult<
  Types.CourseModalOverviewDataQuery,
  Types.CourseModalOverviewDataQueryVariables
>;
export const SearchEvaluationNarrativesDocument = gql`
  query SearchEvaluationNarratives($listingId: Int!) {
    listings_by_pk(listing_id: $listingId) {
      course {
        evaluation_narratives {
          comment
          evaluation_question {
            question_text
            tag
          }
        }
        evaluation_narrative_summaries {
          summary
          evaluation_question {
            question_text
            tag
          }
        }
        evaluation_ratings {
          rating
          evaluation_question {
            question_text
            options
            tag
          }
        }
        evaluation_statistic {
          enrolled
        }
      }
    }
  }
`;

/**
 * __useSearchEvaluationNarrativesQuery__
 *
 * To run a query within a React component, call `useSearchEvaluationNarrativesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSearchEvaluationNarrativesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSearchEvaluationNarrativesQuery({
 *   variables: {
 *      listingId: // value for 'listingId'
 *   },
 * });
 */
export function useSearchEvaluationNarrativesQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  > &
    (
      | {
          variables: Types.SearchEvaluationNarrativesQueryVariables;
          skip?: boolean;
        }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  >(SearchEvaluationNarrativesDocument, options);
}
export function useSearchEvaluationNarrativesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  >(SearchEvaluationNarrativesDocument, options);
}
// @ts-ignore
export function useSearchEvaluationNarrativesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.SearchEvaluationNarrativesQuery,
  Types.SearchEvaluationNarrativesQueryVariables
>;
export function useSearchEvaluationNarrativesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.SearchEvaluationNarrativesQuery,
        Types.SearchEvaluationNarrativesQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.SearchEvaluationNarrativesQuery | undefined,
  Types.SearchEvaluationNarrativesQueryVariables
>;
export function useSearchEvaluationNarrativesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.SearchEvaluationNarrativesQuery,
        Types.SearchEvaluationNarrativesQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.SearchEvaluationNarrativesQuery,
    Types.SearchEvaluationNarrativesQueryVariables
  >(SearchEvaluationNarrativesDocument, options);
}
export type SearchEvaluationNarrativesQueryHookResult = ReturnType<
  typeof useSearchEvaluationNarrativesQuery
>;
export type SearchEvaluationNarrativesLazyQueryHookResult = ReturnType<
  typeof useSearchEvaluationNarrativesLazyQuery
>;
export type SearchEvaluationNarrativesSuspenseQueryHookResult = ReturnType<
  typeof useSearchEvaluationNarrativesSuspenseQuery
>;
export type SearchEvaluationNarrativesQueryResult = Apollo.QueryResult<
  Types.SearchEvaluationNarrativesQuery,
  Types.SearchEvaluationNarrativesQueryVariables
>;
export const ProfModalOverviewDataDocument = gql`
  query ProfModalOverviewData($professorId: Int!, $hasEvals: Boolean!) {
    professors(where: { professor_id: { _eq: $professorId } }) {
      name
      email
      courses_taught
      average_rating @include(if: $hasEvals)
      course_professors {
        course {
          ...CourseModalPrefetchCourseData
          course_id
          evaluation_statistic @include(if: $hasEvals) {
            avg_workload
            avg_rating
          }
        }
      }
    }
  }
  ${CourseModalPrefetchCourseDataFragmentDoc}
`;

/**
 * __useProfModalOverviewDataQuery__
 *
 * To run a query within a React component, call `useProfModalOverviewDataQuery` and pass it any options that fit your needs.
 * When your component renders, `useProfModalOverviewDataQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useProfModalOverviewDataQuery({
 *   variables: {
 *      professorId: // value for 'professorId'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function useProfModalOverviewDataQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  > &
    (
      | { variables: Types.ProfModalOverviewDataQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  >(ProfModalOverviewDataDocument, options);
}
export function useProfModalOverviewDataLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  >(ProfModalOverviewDataDocument, options);
}
// @ts-ignore
export function useProfModalOverviewDataSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.ProfModalOverviewDataQuery,
  Types.ProfModalOverviewDataQueryVariables
>;
export function useProfModalOverviewDataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.ProfModalOverviewDataQuery,
        Types.ProfModalOverviewDataQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.ProfModalOverviewDataQuery | undefined,
  Types.ProfModalOverviewDataQueryVariables
>;
export function useProfModalOverviewDataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.ProfModalOverviewDataQuery,
        Types.ProfModalOverviewDataQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.ProfModalOverviewDataQuery,
    Types.ProfModalOverviewDataQueryVariables
  >(ProfModalOverviewDataDocument, options);
}
export type ProfModalOverviewDataQueryHookResult = ReturnType<
  typeof useProfModalOverviewDataQuery
>;
export type ProfModalOverviewDataLazyQueryHookResult = ReturnType<
  typeof useProfModalOverviewDataLazyQuery
>;
export type ProfModalOverviewDataSuspenseQueryHookResult = ReturnType<
  typeof useProfModalOverviewDataSuspenseQuery
>;
export type ProfModalOverviewDataQueryResult = Apollo.QueryResult<
  Types.ProfModalOverviewDataQuery,
  Types.ProfModalOverviewDataQueryVariables
>;
export const CourseModalFromUrlDocument = gql`
  query CourseModalFromURL($listingId: Int!, $hasEvals: Boolean!) {
    listings_by_pk(listing_id: $listingId) {
      ...CourseModalPrefetchListingData
    }
  }
  ${CourseModalPrefetchListingDataFragmentDoc}
`;

/**
 * __useCourseModalFromUrlQuery__
 *
 * To run a query within a React component, call `useCourseModalFromUrlQuery` and pass it any options that fit your needs.
 * When your component renders, `useCourseModalFromUrlQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCourseModalFromUrlQuery({
 *   variables: {
 *      listingId: // value for 'listingId'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function useCourseModalFromUrlQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  > &
    (
      | { variables: Types.CourseModalFromUrlQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  >(CourseModalFromUrlDocument, options);
}
export function useCourseModalFromUrlLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  >(CourseModalFromUrlDocument, options);
}
// @ts-ignore
export function useCourseModalFromUrlSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseModalFromUrlQuery,
  Types.CourseModalFromUrlQueryVariables
>;
export function useCourseModalFromUrlSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseModalFromUrlQuery,
        Types.CourseModalFromUrlQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseModalFromUrlQuery | undefined,
  Types.CourseModalFromUrlQueryVariables
>;
export function useCourseModalFromUrlSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseModalFromUrlQuery,
        Types.CourseModalFromUrlQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.CourseModalFromUrlQuery,
    Types.CourseModalFromUrlQueryVariables
  >(CourseModalFromUrlDocument, options);
}
export type CourseModalFromUrlQueryHookResult = ReturnType<
  typeof useCourseModalFromUrlQuery
>;
export type CourseModalFromUrlLazyQueryHookResult = ReturnType<
  typeof useCourseModalFromUrlLazyQuery
>;
export type CourseModalFromUrlSuspenseQueryHookResult = ReturnType<
  typeof useCourseModalFromUrlSuspenseQuery
>;
export type CourseModalFromUrlQueryResult = Apollo.QueryResult<
  Types.CourseModalFromUrlQuery,
  Types.CourseModalFromUrlQueryVariables
>;
export const PrereqLinkInfoDocument = gql`
  query PrereqLinkInfo($courseCodes: [String!], $hasEvals: Boolean!) {
    listings(where: { course_code: { _in: $courseCodes } }) {
      ...CourseModalPrefetchListingData
    }
  }
  ${CourseModalPrefetchListingDataFragmentDoc}
`;

/**
 * __usePrereqLinkInfoQuery__
 *
 * To run a query within a React component, call `usePrereqLinkInfoQuery` and pass it any options that fit your needs.
 * When your component renders, `usePrereqLinkInfoQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePrereqLinkInfoQuery({
 *   variables: {
 *      courseCodes: // value for 'courseCodes'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function usePrereqLinkInfoQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  > &
    (
      | { variables: Types.PrereqLinkInfoQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  >(PrereqLinkInfoDocument, options);
}
export function usePrereqLinkInfoLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  >(PrereqLinkInfoDocument, options);
}
// @ts-ignore
export function usePrereqLinkInfoSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.PrereqLinkInfoQuery,
  Types.PrereqLinkInfoQueryVariables
>;
export function usePrereqLinkInfoSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.PrereqLinkInfoQuery,
        Types.PrereqLinkInfoQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.PrereqLinkInfoQuery | undefined,
  Types.PrereqLinkInfoQueryVariables
>;
export function usePrereqLinkInfoSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.PrereqLinkInfoQuery,
        Types.PrereqLinkInfoQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.PrereqLinkInfoQuery,
    Types.PrereqLinkInfoQueryVariables
  >(PrereqLinkInfoDocument, options);
}
export type PrereqLinkInfoQueryHookResult = ReturnType<
  typeof usePrereqLinkInfoQuery
>;
export type PrereqLinkInfoLazyQueryHookResult = ReturnType<
  typeof usePrereqLinkInfoLazyQuery
>;
export type PrereqLinkInfoSuspenseQueryHookResult = ReturnType<
  typeof usePrereqLinkInfoSuspenseQuery
>;
export type PrereqLinkInfoQueryResult = Apollo.QueryResult<
  Types.PrereqLinkInfoQuery,
  Types.PrereqLinkInfoQueryVariables
>;
export const CourseSectionsDocument = gql`
  query CourseSections(
    $courseCode: String!
    $seasonCode: String!
    $hasEvals: Boolean!
  ) {
    listings(
      where: {
        season_code: { _eq: $seasonCode }
        course_code: { _eq: $courseCode }
      }
    ) {
      ...CourseModalPrefetchListingData
      course {
        course_professors {
          professor {
            name
          }
        }
      }
    }
  }
  ${CourseModalPrefetchListingDataFragmentDoc}
`;

/**
 * __useCourseSectionsQuery__
 *
 * To run a query within a React component, call `useCourseSectionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCourseSectionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCourseSectionsQuery({
 *   variables: {
 *      courseCode: // value for 'courseCode'
 *      seasonCode: // value for 'seasonCode'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function useCourseSectionsQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  > &
    (
      | { variables: Types.CourseSectionsQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  >(CourseSectionsDocument, options);
}
export function useCourseSectionsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  >(CourseSectionsDocument, options);
}
// @ts-ignore
export function useCourseSectionsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseSectionsQuery,
  Types.CourseSectionsQueryVariables
>;
export function useCourseSectionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseSectionsQuery,
        Types.CourseSectionsQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseSectionsQuery | undefined,
  Types.CourseSectionsQueryVariables
>;
export function useCourseSectionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseSectionsQuery,
        Types.CourseSectionsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.CourseSectionsQuery,
    Types.CourseSectionsQueryVariables
  >(CourseSectionsDocument, options);
}
export type CourseSectionsQueryHookResult = ReturnType<
  typeof useCourseSectionsQuery
>;
export type CourseSectionsLazyQueryHookResult = ReturnType<
  typeof useCourseSectionsLazyQuery
>;
export type CourseSectionsSuspenseQueryHookResult = ReturnType<
  typeof useCourseSectionsSuspenseQuery
>;
export type CourseSectionsQueryResult = Apollo.QueryResult<
  Types.CourseSectionsQuery,
  Types.CourseSectionsQueryVariables
>;
export const CourseDataFromListingIdsDocument = gql`
  query CourseDataFromListingIds($listingIds: [Int!]!) {
    listings(where: { listing_id: { _in: $listingIds } }) {
      listing_id
      crn
      course_code
      season_code
      course {
        same_course_id
      }
    }
  }
`;

/**
 * __useCourseDataFromListingIdsQuery__
 *
 * To run a query within a React component, call `useCourseDataFromListingIdsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCourseDataFromListingIdsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCourseDataFromListingIdsQuery({
 *   variables: {
 *      listingIds: // value for 'listingIds'
 *   },
 * });
 */
export function useCourseDataFromListingIdsQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  > &
    (
      | {
          variables: Types.CourseDataFromListingIdsQueryVariables;
          skip?: boolean;
        }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  >(CourseDataFromListingIdsDocument, options);
}
export function useCourseDataFromListingIdsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  >(CourseDataFromListingIdsDocument, options);
}
// @ts-ignore
export function useCourseDataFromListingIdsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseDataFromListingIdsQuery,
  Types.CourseDataFromListingIdsQueryVariables
>;
export function useCourseDataFromListingIdsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseDataFromListingIdsQuery,
        Types.CourseDataFromListingIdsQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseDataFromListingIdsQuery | undefined,
  Types.CourseDataFromListingIdsQueryVariables
>;
export function useCourseDataFromListingIdsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseDataFromListingIdsQuery,
        Types.CourseDataFromListingIdsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.CourseDataFromListingIdsQuery,
    Types.CourseDataFromListingIdsQueryVariables
  >(CourseDataFromListingIdsDocument, options);
}
export type CourseDataFromListingIdsQueryHookResult = ReturnType<
  typeof useCourseDataFromListingIdsQuery
>;
export type CourseDataFromListingIdsLazyQueryHookResult = ReturnType<
  typeof useCourseDataFromListingIdsLazyQuery
>;
export type CourseDataFromListingIdsSuspenseQueryHookResult = ReturnType<
  typeof useCourseDataFromListingIdsSuspenseQuery
>;
export type CourseDataFromListingIdsQueryResult = Apollo.QueryResult<
  Types.CourseDataFromListingIdsQuery,
  Types.CourseDataFromListingIdsQueryVariables
>;
export const CourseDataFromSameCourseIdsDocument = gql`
  query CourseDataFromSameCourseIds(
    $sameCourseIds: [Int!]!
    $hasEvals: Boolean!
  ) {
    listings(where: { course: { same_course_id: { _in: $sameCourseIds } } }) {
      course_code
      crn
      listing_id
      season_code
      course {
        same_course_id
        title
        course_professors {
          professor {
            name
          }
        }
        evaluation_statistic @include(if: $hasEvals) {
          avg_workload
          avg_rating
        }
      }
    }
  }
`;

/**
 * __useCourseDataFromSameCourseIdsQuery__
 *
 * To run a query within a React component, call `useCourseDataFromSameCourseIdsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCourseDataFromSameCourseIdsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCourseDataFromSameCourseIdsQuery({
 *   variables: {
 *      sameCourseIds: // value for 'sameCourseIds'
 *      hasEvals: // value for 'hasEvals'
 *   },
 * });
 */
export function useCourseDataFromSameCourseIdsQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  > &
    (
      | {
          variables: Types.CourseDataFromSameCourseIdsQueryVariables;
          skip?: boolean;
        }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  >(CourseDataFromSameCourseIdsDocument, options);
}
export function useCourseDataFromSameCourseIdsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  >(CourseDataFromSameCourseIdsDocument, options);
}
// @ts-ignore
export function useCourseDataFromSameCourseIdsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseDataFromSameCourseIdsQuery,
  Types.CourseDataFromSameCourseIdsQueryVariables
>;
export function useCourseDataFromSameCourseIdsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseDataFromSameCourseIdsQuery,
        Types.CourseDataFromSameCourseIdsQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.CourseDataFromSameCourseIdsQuery | undefined,
  Types.CourseDataFromSameCourseIdsQueryVariables
>;
export function useCourseDataFromSameCourseIdsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.CourseDataFromSameCourseIdsQuery,
        Types.CourseDataFromSameCourseIdsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.CourseDataFromSameCourseIdsQuery,
    Types.CourseDataFromSameCourseIdsQueryVariables
  >(CourseDataFromSameCourseIdsDocument, options);
}
export type CourseDataFromSameCourseIdsQueryHookResult = ReturnType<
  typeof useCourseDataFromSameCourseIdsQuery
>;
export type CourseDataFromSameCourseIdsLazyQueryHookResult = ReturnType<
  typeof useCourseDataFromSameCourseIdsLazyQuery
>;
export type CourseDataFromSameCourseIdsSuspenseQueryHookResult = ReturnType<
  typeof useCourseDataFromSameCourseIdsSuspenseQuery
>;
export type CourseDataFromSameCourseIdsQueryResult = Apollo.QueryResult<
  Types.CourseDataFromSameCourseIdsQuery,
  Types.CourseDataFromSameCourseIdsQueryVariables
>;
export const LatestCurrentOfferingDocument = gql`
  query LatestCurrentOffering($sameCourseId: Int!, $seasonCodes: [String!]!) {
    courses(
      where: {
        same_course_id: { _eq: $sameCourseId }
        season_code: { _in: $seasonCodes }
      }
      order_by: { season_code: desc }
      limit: 1
    ) {
      season_code
      listings(limit: 1) {
        crn
        course_code
      }
    }
  }
`;

/**
 * __useLatestCurrentOfferingQuery__
 *
 * To run a query within a React component, call `useLatestCurrentOfferingQuery` and pass it any options that fit your needs.
 * When your component renders, `useLatestCurrentOfferingQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useLatestCurrentOfferingQuery({
 *   variables: {
 *      sameCourseId: // value for 'sameCourseId'
 *      seasonCodes: // value for 'seasonCodes'
 *   },
 * });
 */
export function useLatestCurrentOfferingQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  > &
    (
      | { variables: Types.LatestCurrentOfferingQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  >(LatestCurrentOfferingDocument, options);
}
export function useLatestCurrentOfferingLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  >(LatestCurrentOfferingDocument, options);
}
// @ts-ignore
export function useLatestCurrentOfferingSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.LatestCurrentOfferingQuery,
  Types.LatestCurrentOfferingQueryVariables
>;
export function useLatestCurrentOfferingSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.LatestCurrentOfferingQuery,
        Types.LatestCurrentOfferingQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.LatestCurrentOfferingQuery | undefined,
  Types.LatestCurrentOfferingQueryVariables
>;
export function useLatestCurrentOfferingSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.LatestCurrentOfferingQuery,
        Types.LatestCurrentOfferingQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.LatestCurrentOfferingQuery,
    Types.LatestCurrentOfferingQueryVariables
  >(LatestCurrentOfferingDocument, options);
}
export type LatestCurrentOfferingQueryHookResult = ReturnType<
  typeof useLatestCurrentOfferingQuery
>;
export type LatestCurrentOfferingLazyQueryHookResult = ReturnType<
  typeof useLatestCurrentOfferingLazyQuery
>;
export type LatestCurrentOfferingSuspenseQueryHookResult = ReturnType<
  typeof useLatestCurrentOfferingSuspenseQuery
>;
export type LatestCurrentOfferingQueryResult = Apollo.QueryResult<
  Types.LatestCurrentOfferingQuery,
  Types.LatestCurrentOfferingQueryVariables
>;
export const PastCourseMeetingsDocument = gql`
  query PastCourseMeetings($sameCourseIds: [Int!]!, $seasonCode: String!) {
    courses(
      where: {
        same_course_id: { _in: $sameCourseIds }
        season_code: { _lt: $seasonCode }
      }
      distinct_on: [same_course_id, section]
      order_by: [
        { same_course_id: asc }
        { section: asc }
        { season_code: desc }
      ]
    ) {
      same_course_id
      season_code
      section
      course_meetings {
        days_of_week
        start_time
        end_time
      }
    }
  }
`;

/**
 * __usePastCourseMeetingsQuery__
 *
 * To run a query within a React component, call `usePastCourseMeetingsQuery` and pass it any options that fit your needs.
 * When your component renders, `usePastCourseMeetingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePastCourseMeetingsQuery({
 *   variables: {
 *      sameCourseIds: // value for 'sameCourseIds'
 *      seasonCode: // value for 'seasonCode'
 *   },
 * });
 */
export function usePastCourseMeetingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  > &
    (
      | { variables: Types.PastCourseMeetingsQueryVariables; skip?: boolean }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  >(PastCourseMeetingsDocument, options);
}
export function usePastCourseMeetingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  >(PastCourseMeetingsDocument, options);
}
// @ts-ignore
export function usePastCourseMeetingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.PastCourseMeetingsQuery,
  Types.PastCourseMeetingsQueryVariables
>;
export function usePastCourseMeetingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.PastCourseMeetingsQuery,
        Types.PastCourseMeetingsQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.PastCourseMeetingsQuery | undefined,
  Types.PastCourseMeetingsQueryVariables
>;
export function usePastCourseMeetingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.PastCourseMeetingsQuery,
        Types.PastCourseMeetingsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.PastCourseMeetingsQuery,
    Types.PastCourseMeetingsQueryVariables
  >(PastCourseMeetingsDocument, options);
}
export type PastCourseMeetingsQueryHookResult = ReturnType<
  typeof usePastCourseMeetingsQuery
>;
export type PastCourseMeetingsLazyQueryHookResult = ReturnType<
  typeof usePastCourseMeetingsLazyQuery
>;
export type PastCourseMeetingsSuspenseQueryHookResult = ReturnType<
  typeof usePastCourseMeetingsSuspenseQuery
>;
export type PastCourseMeetingsQueryResult = Apollo.QueryResult<
  Types.PastCourseMeetingsQuery,
  Types.PastCourseMeetingsQueryVariables
>;
export const AcademicCalendarEventsDocument = gql`
  query AcademicCalendarEvents($seasonCode: String!) {
    academic_calendar_events(
      where: { season_code: { _eq: $seasonCode } }
      order_by: { start_date: asc }
    ) {
      event_type
      start_date
      end_date
      transfer_day
    }
  }
`;

/**
 * __useAcademicCalendarEventsQuery__
 *
 * To run a query within a React component, call `useAcademicCalendarEventsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAcademicCalendarEventsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAcademicCalendarEventsQuery({
 *   variables: {
 *      seasonCode: // value for 'seasonCode'
 *   },
 * });
 */
export function useAcademicCalendarEventsQuery(
  baseOptions: Apollo.QueryHookOptions<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  > &
    (
      | {
          variables: Types.AcademicCalendarEventsQueryVariables;
          skip?: boolean;
        }
      | { skip: boolean }
    ),
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  >(AcademicCalendarEventsDocument, options);
}
export function useAcademicCalendarEventsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  >,
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  >(AcademicCalendarEventsDocument, options);
}
// @ts-ignore
export function useAcademicCalendarEventsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  >,
): Apollo.UseSuspenseQueryResult<
  Types.AcademicCalendarEventsQuery,
  Types.AcademicCalendarEventsQueryVariables
>;
export function useAcademicCalendarEventsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.AcademicCalendarEventsQuery,
        Types.AcademicCalendarEventsQueryVariables
      >,
): Apollo.UseSuspenseQueryResult<
  Types.AcademicCalendarEventsQuery | undefined,
  Types.AcademicCalendarEventsQueryVariables
>;
export function useAcademicCalendarEventsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        Types.AcademicCalendarEventsQuery,
        Types.AcademicCalendarEventsQueryVariables
      >,
) {
  const options =
    baseOptions === Apollo.skipToken
      ? baseOptions
      : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    Types.AcademicCalendarEventsQuery,
    Types.AcademicCalendarEventsQueryVariables
  >(AcademicCalendarEventsDocument, options);
}
export type AcademicCalendarEventsQueryHookResult = ReturnType<
  typeof useAcademicCalendarEventsQuery
>;
export type AcademicCalendarEventsLazyQueryHookResult = ReturnType<
  typeof useAcademicCalendarEventsLazyQuery
>;
export type AcademicCalendarEventsSuspenseQueryHookResult = ReturnType<
  typeof useAcademicCalendarEventsSuspenseQuery
>;
export type AcademicCalendarEventsQueryResult = Apollo.QueryResult<
  Types.AcademicCalendarEventsQuery,
  Types.AcademicCalendarEventsQueryVariables
>;
