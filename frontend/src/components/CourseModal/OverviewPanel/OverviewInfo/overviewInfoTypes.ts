import type { CourseModalOverviewDataQuery } from '../../../../generated/graphql-types';

export type CourseInfo = NonNullable<
  CourseModalOverviewDataQuery['self']
>['course'];
