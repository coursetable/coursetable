import z from 'zod';
import { fetchAPI } from './fetchAPI';
import type {
  CatalogBySeasonQuery,
  EvalsBySeasonQuery,
} from '../../generated/graphql-types';
import type { Season } from '../graphql-types';

const catalogMetadataSchema = z.object({
  last_update: z.string().transform((x) => new Date(x)),
});

export type CatalogMetadata = z.infer<typeof catalogMetadataSchema>;

export function fetchCatalogMetadata() {
  return fetchAPI('/catalog/metadata', {
    breadcrumb: {
      category: 'catalog',
      message: 'Fetching catalog metadata',
    },
    schema: catalogMetadataSchema,
  });
}

type CoursePublic = CatalogBySeasonQuery['courses'][number];

export async function fetchCatalog(season: Season) {
  const breadcrumb = {
    category: 'catalog',
    message: `Fetching catalog ${season}`,
  };
  const res = await fetchAPI(`/catalog/public/${season}`, {
    breadcrumb,
  });
  if (!res) return undefined;
  const data = res as CatalogBySeasonQuery['courses'];
  const info = new Map<number, CoursePublic>();
  for (const course of data) info.set(course.course_id, course);
  return info;
}

type CourseEvals = EvalsBySeasonQuery['courses'][number];

type CourseMeetingWithLocation = CoursePublic['course_meetings'][number] & {
  location?: CourseEvals['course_meetings'][number]['location'];
};

type CoursePublicWithOptionalLocation = Omit<
  CoursePublic,
  'course_meetings'
> & {
  course_meetings: CourseMeetingWithLocation[];
};

export type CatalogListing = CoursePublic['listings'][number] & {
  course: CoursePublicWithOptionalLocation &
    Partial<Omit<CourseEvals, 'course_meetings'>>;
};

export async function fetchEvals(season: Season) {
  const res = await fetchAPI(`/catalog/evals/${season}`, {
    breadcrumb: {
      category: 'evals',
      message: `Fetching evals ${season}`,
    },
  });
  if (!res) return undefined;
  const data = res as EvalsBySeasonQuery['courses'];
  const info = new Map<number, CourseEvals>();
  for (const course of data) info.set(course.course_id, course);
  return info;
}
