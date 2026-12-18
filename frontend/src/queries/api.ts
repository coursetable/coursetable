// This file contains all the interactions with the backend. In testing, we can
// swap this file with a file that serves static data instead of making network
// requests.
import * as Sentry from '@sentry/react';
import { toast } from 'sonner';
import z from 'zod';

import {
  seasonSchema,
  crnSchema,
  netIdSchema,
  type Season,
  type Crn,
  type NetId,
} from './graphql-types';
import { API_ENDPOINT } from '../config';
import type {
  CatalogBySeasonQuery,
  EvalsBySeasonQuery,
} from '../generated/graphql-types';
import { createLocalStorageSlot } from '../utilities/browserStorage';
import {
  bumpCatalogCacheBustToken,
  getCatalogCacheBustToken,
  isCatalogEndpoint,
} from '../utilities/catalogCache';
import {
  personalBlocksSchema,
  type PersonalBlock,
} from '../utilities/personalBlock';

// Coalesce identical concurrent worksheet updates (e.g., double-clicks).
const inflightWorksheetUpdates = new Map<string, Promise<boolean>>();

type BaseFetchOptions = {
  breadcrumb: Sentry.Breadcrumb & {
    message: string;
    category: string;
  };
  cacheBust?: boolean;
  sensitiveBody?: boolean;
  /**
   * Receives the parsed error code. If it returns true, the error is considered
   * handled and no further reporting is done. Only HTTP errors can be handled.
   */
  handleErrorCode?: (errCode: string) => boolean;
  /**
   * When the API returns a JSON `{ error: "<code>" }` body, map that code to a
   * return value instead of using default toasts / throws. Used e.g. for 404
   * profile vs session expiry (both may use USER_NOT_FOUND).
   */
  mapHttpError?: { [errorCode: string]: unknown };
};

const isJsonParseError = (err: unknown) =>
  err instanceof SyntaxError ||
  (typeof err === 'object' &&
    err !== null &&
    Object.hasOwn(err, 'name') &&
    (err as { name?: string }).name === 'SyntaxError');

const buildApiUrl = (endpointSuffix: string, cacheBust: boolean) => {
  const url = new URL(`${API_ENDPOINT}/api${endpointSuffix}`);
  if (isCatalogEndpoint(endpointSuffix)) {
    const token = cacheBust
      ? bumpCatalogCacheBustToken()
      : getCatalogCacheBustToken();
    if (token) url.searchParams.set('cacheBust', token);
  }
  return url.toString();
};

function parseWithWarning<T extends z.ZodSchema<unknown>>(
  schema: T,
  data: unknown,
  breadcrumb: Sentry.Breadcrumb & {
    message: string;
    category: string;
  },
): z.infer<T> | undefined {
  const res = schema.safeParse(data);
  if (res.success) return res.data;
  Sentry.addBreadcrumb({
    level: 'info',
    ...breadcrumb,
  });
  Sentry.captureException(res.error);
  toast.error(
    `The server returned a response we cannot understand while ${breadcrumb.message.toLowerCase()}. Please try refreshing the page and/or reopening in a new tab.`,
  );
  return undefined;
}

/**
 * Performs a POST request to the API. No schema provided means no response body
 * is expected. In this case, it returns a boolean indicating whether the
 * request was successful (200 status code).
 */
async function fetchAPI(
  endpointSuffix: string,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  options: BaseFetchOptions & ({ body: {} } | { method: 'POST' }),
): Promise<boolean>;
/**
 * Performs a GET request to the API. Returns a non-null value containing the
 * response body (without validation) if the request was successful, or
 * undefined if an error occurred.
 */
async function fetchAPI(
  endpointSuffix: string,
  options: BaseFetchOptions,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
): Promise<{} | undefined>;
/**
 * Performs either a GET or POST request to the API, depending on whether a body
 * is present. A response body is expected and will be parsed.
 * Returns the parsed response if successful, or undefined if an error occurred.
 */
async function fetchAPI<T extends z.ZodSchema>(
  endpointSuffix: string,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  options: BaseFetchOptions & { body?: {}; schema: T },
): Promise<z.infer<T> | undefined>;
async function fetchAPI(
  endpointSuffix: string,
  options: BaseFetchOptions & {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    body?: {};
    method?: 'POST' | 'GET';
    schema?: z.ZodType<unknown>;
  },
): Promise<unknown> {
  const {
    body,
    method,
    schema,
    breadcrumb,
    handleErrorCode,
    mapHttpError,
    cacheBust,
    sensitiveBody,
  } = options;
  const payload = JSON.stringify(body);
  const isCatalogRequest = isCatalogEndpoint(endpointSuffix);
  const shouldCacheBust = Boolean(cacheBust);
  const fetchInit: RequestInit = body
    ? {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      }
    : {
        method: method ?? 'GET',
        credentials: 'include',
      };
  if (isCatalogRequest && shouldCacheBust) fetchInit.cache = 'no-store';
  const noResExpected = !schema && fetchInit.method === 'POST';
  try {
    const res = await fetch(
      buildApiUrl(endpointSuffix, shouldCacheBust),
      fetchInit,
    );
    if (!res.ok) {
      let errorCode = '';
      // First: try to parse out a structured error code
      try {
        const parsedError = ((await res.json()) as { error?: unknown } | null)
          ?.error;
        errorCode = typeof parsedError === 'string' ? parsedError : '';
      } catch {}
      // Fall back to status text
      errorCode ||= res.statusText;
      if (mapHttpError && errorCode && Object.hasOwn(mapHttpError, errorCode))
        return mapHttpError[errorCode];
      // Handle common errors uniformly
      switch (errorCode) {
        case 'USER_NOT_FOUND':
          toast.info('Login expired. Please log in again.');
          return noResExpected ? false : undefined;
        case 'INVALID_REQUEST':
          toast.error(
            'The server did not understand this request. Please refresh the page and try again.',
          );
          return noResExpected ? false : undefined;
        default:
          // Let the handler handle it first
          if (handleErrorCode?.(errorCode))
            return noResExpected ? false : undefined;
          throw new Error(errorCode);
      }
    }
    // If no res body is expected, return early
    if (noResExpected) return true;
    try {
      const rawData: unknown = await res.json();
      // Only parse if a schema is provided
      if (!schema) return rawData;
      return parseWithWarning(schema, rawData, breadcrumb);
    } catch (err) {
      if (isCatalogRequest && !shouldCacheBust && isJsonParseError(err)) {
        return await fetchAPI(endpointSuffix, {
          ...options,
          cacheBust: true,
        });
      }
      throw err;
    }
  } catch (err) {
    Sentry.addBreadcrumb({
      level: 'info',
      ...breadcrumb,
      message:
        body && !sensitiveBody
          ? `${breadcrumb.message} ${payload}`
          : breadcrumb.message,
    });
    Sentry.captureException(err);
    toast.error(
      `Failed while ${breadcrumb.message.toLowerCase()}: ${String(err)}`,
    );
    return noResExpected ? false : undefined;
  }
}

type UpdateWorksheetCourseAction = {
  season: Season;
  crn: Crn;
  worksheetNumber: number;
} & (
  | {
      action: 'add';
      color: string;
      colorIndex: number | null;
      hidden: boolean;
    }
  | {
      action: 'remove' | 'update';
      color?: string;
      colorIndex?: number | null;
      hidden?: boolean;
    }
);

export async function updateWorksheetCourses(
  body: UpdateWorksheetCourseAction | UpdateWorksheetCourseAction[],
): Promise<boolean> {
  const MAX_BATCH_SIZE = 50; // Keep payloads small to avoid 413 Request Entity Too Large.

  const requestInternal = (
    payload: UpdateWorksheetCourseAction | UpdateWorksheetCourseAction[],
  ) =>
    fetchAPI('/user/updateWorksheetCourses', {
      body: payload,
      handleErrorCode(err) {
        switch (err) {
          // These errors can be triggered if the user clicks the button twice
          // in a row. we coalesce identical in-flight requests above to avoid
          // the race but keep the handler for safety.
          case 'ALREADY_BOOKMARKED':
            toast.error('You have already added this class to your worksheet');
            return true;
          case 'NOT_BOOKMARKED':
            toast.error(
              'You have already removed this class from your worksheet',
            );
            return true;
          case 'WORKSHEET_NOT_FOUND':
            toast.error(
              'That worksheet does not exist for this season. Try your main worksheet.',
            );
            return true;
          default:
            return false;
        }
      },
      breadcrumb: {
        category: 'worksheet',
        message: 'Updating worksheet',
      },
    });

  const request = (
    payload: UpdateWorksheetCourseAction | UpdateWorksheetCourseAction[],
  ) => {
    // Ignore randomly chosen add colors so rapid double-clicks coalesce.
    // Keep color for update actions where it is intentional.
    const normalize = (item: UpdateWorksheetCourseAction) => {
      if (item.action !== 'add') return item;
      const { color: _color, ...rest } = item;
      return rest;
    };
    const key = JSON.stringify(
      Array.isArray(payload) ? payload.map(normalize) : normalize(payload),
    );
    const existing = inflightWorksheetUpdates.get(key);
    if (existing) return existing;
    const pending = requestInternal(payload).finally(() =>
      inflightWorksheetUpdates.delete(key),
    );
    inflightWorksheetUpdates.set(key, pending);
    return pending;
  };

  if (!Array.isArray(body) || body.length <= MAX_BATCH_SIZE)
    return request(body);

  for (let i = 0; i < body.length; i += MAX_BATCH_SIZE) {
    const batch = body.slice(i, i + MAX_BATCH_SIZE);
    if (batch.length === 0) continue;
    if (batch.length === 1) {
      const [single] = batch;
      const ok = await request(single!);
      if (!ok) return false;
    } else {
      const ok = await request(batch);
      if (!ok) return false;
    }
  }

  return true;
}

export async function updateWishlistCourses(
  body: {
    season: Season;
    crn: Crn;
  } & (
    | {
        action: 'add';
      }
    | {
        action: 'remove';
      }
  ),
): Promise<boolean> {
  return await fetchAPI('/user/updateWishlistCourses', {
    body,
    breadcrumb: {
      category: 'wishlist',
      message: 'Updating wishlist',
    },
    handleErrorCode(err) {
      switch (err) {
        case 'ALREADY_BOOKMARKED':
          toast.error('You have already added this class to your wishlist');
          return true;
        case 'NOT_BOOKMARKED':
          toast.error('You have already removed this class from your wishlist');
          return true;
        default:
          return false;
      }
    },
  });
}

export async function updateWorksheetMetadata(
  body: {
    season: Season;
  } & (
    | {
        action: 'add';
        name: string;
      }
    | {
        action: 'delete';
        worksheetNumber: number;
      }
    | {
        action: 'rename';
        worksheetNumber: number;
        name: string;
      }
    | {
        action: 'setPersonalBlocks';
        worksheetNumber: number;
        personalBlocks: PersonalBlock[];
      }
    | {
        action: 'setPrivate';
        worksheetNumber: number;
        private: boolean;
      }
    | {
        action: 'setLockCustomColors';
        worksheetNumber: number;
        lockCustomColors: boolean;
      }
    | {
        action: 'setColorTheme';
        worksheetNumber: number;
        colorThemeId: number;
        // Recolored for the new theme; saved together with it
        courses: { crn: Crn; color: string; colorIndex: number | null }[];
      }
  ),
): Promise<boolean> {
  return await fetchAPI('/user/updateWorksheetMetadata', {
    body,
    breadcrumb: {
      category: 'worksheet',
      message: `Updating worksheet names`,
    },
    handleErrorCode(err) {
      switch (err) {
        case 'WORKSHEET_NOT_FOUND':
          toast.error('Worksheet not found.');
          return true;
        case 'THEME_NOT_FOUND':
          toast.error('Theme not found.');
          return true;
        default:
          return false;
      }
    },
  });
}

const hiddenCoursesStorage = createLocalStorageSlot<{
  [seasonCode: Season]: { [crn: Crn]: boolean };
}>('hiddenCourses');

export function setCourseHidden({
  season,
  worksheetNumber,
  crn,
  hidden,
}: {
  season: Season;
  worksheetNumber: number;
  crn: Crn | Crn[];
  hidden: boolean;
}): Promise<boolean> {
  if (Array.isArray(crn)) {
    const actions = crn.map((c) => ({
      action: 'update',
      season,
      worksheetNumber,
      crn: c,
      hidden,
    }));
    return fetchAPI('/user/updateWorksheetCourses', {
      body: actions,
      breadcrumb: {
        category: 'worksheet',
        message: 'Batch updating worksheet hidden status',
      },
    });
  }
  return fetchAPI('/user/updateWorksheetCourses', {
    body: {
      action: 'update',
      season,
      crn,
      worksheetNumber,
      hidden,
    },
    breadcrumb: {
      category: 'worksheet',
      message: 'Updating worksheet hidden status',
    },
  });
}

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

export async function logout() {
  const res = await fetchAPI('/auth/logout', {
    method: 'POST',
    breadcrumb: {
      category: 'user',
      message: 'Signing out',
    },
  });
  return res;
}

const requestResSchema = z.object({
  token: z.string(),
  salt: z.string(),
  courseInfo: z.array(
    z.object({
      courseId: z.number(),
      courseTitle: z.string(),
      courseRatingIndex: z.number(),
      courseOceUrl: z.string(),
    }),
  ),
  challengeTries: z.number(),
  maxChallengeTries: z.number(),
});

export type RequestChallengeResBody = z.infer<typeof requestResSchema>;

export async function requestChallenge(): Promise<
  | { status: 'success'; data: z.infer<typeof requestResSchema> }
  | { status: 'error'; message?: string }
> {
  let message: string | undefined = undefined;
  const res = await fetchAPI('/challenge/request', {
    schema: requestResSchema,
    breadcrumb: {
      category: 'challenge',
      message: 'Requesting challenge',
    },
    handleErrorCode(err) {
      message = err;
      // Intercept all errors
      return true;
    },
  });
  if (!res) return { status: 'error', message };
  return { status: 'success', data: res };
}

const verifyResSchema = z.object({
  results: z.array(z.boolean()),
  challengeTries: z.number(),
  maxChallengeTries: z.number(),
});

export async function verifyChallenge(body: {
  token: string;
  salt: string;
  answers: {
    answer: number;
    courseRatingId: number;
    courseRatingIndex: number;
  }[];
}): Promise<
  | { status: 'accepted' }
  | { status: 'rejected'; data: z.infer<typeof verifyResSchema> }
  | { status: 'error'; message: string | undefined }
> {
  let message: string | undefined = undefined;
  const res = await fetchAPI('/challenge/verify', {
    body,
    schema: verifyResSchema,
    breadcrumb: {
      category: 'challenge',
      message: 'Verifying challenge',
    },
    handleErrorCode(err) {
      message = err;
      // Intercept all errors
      return true;
    },
  });
  if (!res) return { status: 'error', message };
  return res.results.every((x) => x)
    ? { status: 'accepted' }
    : { status: 'rejected', data: res };
}

const userInfoSchema = z.object({
  netId: netIdSchema,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  email: z.string().nullable(),
  hasEvals: z.boolean(),
  year: z.number().nullable(),
  school: z.string().nullable(),
  major: z.string().nullable(),
});

export type UserInfo = z.infer<typeof userInfoSchema>;

export const yaleMojiAvatarSchema = z.object({
  version: z.number().int().positive().safe(),
  png_url: z.string().url().startsWith('https://'),
  svg_url: z.string().url().startsWith('https://'),
  background_url: z.string().url().startsWith('https://'),
});

export type YaleMojiAvatar = z.infer<typeof yaleMojiAvatarSchema>;

export async function getYaleMojiAvatars(netids: string[]) {
  try {
    const response = await fetch(`${API_ENDPOINT}/api/user/yalemoji/lookup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ netids }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return undefined;
    const result = z
      .object({ users: z.record(yaleMojiAvatarSchema.nullable()) })
      .safeParse(await response.json());
    return result.success ? result.data.users : undefined;
  } catch {
    return undefined;
  }
}

export async function getYaleMojiAvatar(
  netId: NetId,
): Promise<YaleMojiAvatar | null | undefined> {
  try {
    const response = await fetch(`${API_ENDPOINT}/api/user/yalemoji`, {
      credentials: 'include',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return undefined;
    const result = z
      .object({ netId: netIdSchema, avatar: yaleMojiAvatarSchema.nullable() })
      .safeParse(await response.json());
    return result.success && result.data.netId === netId
      ? result.data.avatar
      : undefined;
  } catch {
    return undefined;
  }
}

export async function getUserInfo() {
  const res = await fetchAPI('/user/info', {
    schema: userInfoSchema,
    breadcrumb: {
      category: 'user',
      message: 'Fetching user info',
    },
  });
  return res;
}

const visibilitySettingSchema = z.union([
  z.literal('self'),
  z.literal('friends'),
  z.literal('public'),
]);

const profilePrivacySchema = z.object({
  nameVisibility: visibilitySettingSchema,
  emailVisibility: visibilitySettingSchema,
  yearVisibility: visibilitySettingSchema,
  schoolVisibility: visibilitySettingSchema,
  majorVisibility: visibilitySettingSchema,
});

const myProfileSchema = z.object({
  netId: netIdSchema,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  preferredFirstName: z.string().nullable(),
  preferredLastName: z.string().nullable(),
  displayFirstName: z.string().nullable(),
  displayLastName: z.string().nullable(),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  year: z.number().nullable(),
  school: z.string().nullable(),
  major: z.string().nullable(),
  hasEvals: z.boolean(),
  evalsRevoked: z.boolean(),
  profilePageEnabled: z.boolean(),
  allowAnonymousProfileView: z.boolean(),
  privacy: profilePrivacySchema,
});

export type MyProfile = z.infer<typeof myProfileSchema>;
export type ProfilePrivacy = z.infer<typeof profilePrivacySchema>;

export function getMyProfile() {
  return fetchAPI('/profile/me', {
    schema: myProfileSchema,
    breadcrumb: {
      category: 'profile',
      message: 'Fetching my profile settings',
    },
  });
}

export function updateMyProfile(body: {
  preferredFirstName?: string | null;
  preferredLastName?: string | null;
  profilePageEnabled?: boolean;
  allowAnonymousProfileView?: boolean;
  privacy?: Partial<ProfilePrivacy>;
}) {
  return fetchAPI('/profile/me', {
    body,
    schema: myProfileSchema,
    breadcrumb: {
      category: 'profile',
      message: 'Updating profile settings',
    },
  });
}

const revokeEvaluationsSchema = z.object({
  hasEvals: z.boolean(),
  evalsRevoked: z.boolean(),
});

export function revokeEvaluationsAccess() {
  return fetchAPI('/profile/me/revokeEvaluations', {
    body: {},
    schema: revokeEvaluationsSchema,
    breadcrumb: {
      category: 'profile',
      message: 'Revoking evaluations access',
    },
  });
}

const sharedProfileSchema = z.object({
  netId: netIdSchema,
  yalemoji: yaleMojiAvatarSchema.nullable().optional(),
  relation: z.union([
    z.literal('self'),
    z.literal('friend'),
    z.literal('stranger'),
  ]),
  displayName: z.string().nullable(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  email: z.string().nullable(),
  year: z.number().nullable(),
  school: z.string().nullable(),
  major: z.string().nullable(),
  visible: z.object({
    name: z.boolean(),
    email: z.boolean(),
    year: z.boolean(),
    school: z.boolean(),
    major: z.boolean(),
  }),
});

export type SharedProfile = z.infer<typeof sharedProfileSchema>;

export const sharedProfileNotFound = { notFound: true as const };

export type SharedProfileResult =
  | SharedProfile
  | typeof sharedProfileNotFound
  | undefined;

export function isLoadedSharedProfile(
  value: SharedProfileResult,
): value is SharedProfile {
  return (
    value !== undefined &&
    typeof value === 'object' &&
    Object.hasOwn(value, 'netId')
  );
}

export function getSharedProfile(netId: NetId): Promise<SharedProfileResult> {
  return fetchAPI(`/profile/${netId}`, {
    schema: sharedProfileSchema,
    mapHttpError: {
      USER_NOT_FOUND: sharedProfileNotFound,
    },
    breadcrumb: {
      category: 'profile',
      message: 'Fetching shared profile',
    },
  }) as Promise<SharedProfileResult>;
}

const profileSearchResultSchema = z.object({
  netId: netIdSchema,
  relation: z.union([
    z.literal('self'),
    z.literal('friend'),
    z.literal('stranger'),
  ]),
  displayName: z.string().nullable(),
});

const profileSearchSchema = z.object({
  profiles: z.array(profileSearchResultSchema),
});

export type ProfileSearchResult = z.infer<typeof profileSearchResultSchema>;

export function searchProfiles(query: string, limit = 20) {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
  });
  return fetchAPI(`/profile/search?${params.toString()}`, {
    schema: profileSearchSchema,
    breadcrumb: {
      category: 'profile',
      message: 'Searching profiles',
    },
  });
}

// Shared schema for worksheet courses (used by both user and friends)
const worksheetCourseSchema = z.object({
  crn: crnSchema,
  color: z.string(),
  // Friends' worksheets don't include this
  colorIndex: z.number().nullable().optional(),
  hidden: z.boolean().nullable(),
  sameCourseId: z.number().nullable().optional(),
});

// Shared schema for worksheet structure
const worksheetSchema = z.object({
  personalBlocks: personalBlocksSchema.optional(),
  name: z.string(),
  private: z.boolean().optional(),
  // Friends' worksheets don't include this
  lockCustomColors: z.boolean().optional(),
  // Null means the user's default theme. Friends' worksheets don't include it
  colorThemeId: z.number().nullable().optional(),
  courses: z.array(worksheetCourseSchema),
});

// Shared schema for season/worksheet mapping with transform
const worksheetsMapSchema = z
  .record(
    // Key: season
    z.record(
      // Key: worksheet number
      worksheetSchema,
    ),
  )
  .transform((data) => {
    type Worksheet = NonNullable<(typeof data)[Season]>[string];
    // Transform the object record to a map
    const res = new Map<Season, Map<number, Worksheet>>();
    for (const season of Object.keys(data)) {
      const seasonMap = new Map<number, Worksheet>();
      for (const num of Object.keys(data[season]!))
        seasonMap.set(Number(num), data[season]![num]!);
      res.set(season as Season, seasonMap);
    }
    return res;
  });

const userWorksheetsSchema = worksheetsMapSchema;

// Change index type to be more specific. We don't use the key type of z.record
// on purpose; see https://github.com/colinhacks/zod/pull/2287
export type UserWorksheets = z.infer<typeof userWorksheetsSchema>;

export async function fetchUserWorksheets() {
  const res = await fetchAPI('/user/worksheets', {
    schema: z.object({
      data: userWorksheetsSchema,
      sameCourseIdToCrns: z.record(z.array(z.number())),
    }),
    breadcrumb: {
      category: 'user',
      message: 'Fetching user data',
    },
  });
  if (!res) return undefined;
  const hiddenCourses = hiddenCoursesStorage.get();
  if (!hiddenCourses) return res;
  // If the server doesn't know about the hidden status for any course, but
  // there exists locally stored data, then we use this and sync it with the
  // server. This is a one-time operation to migrate from our old client-side
  // logic to be server-side, to make it consistent between devices and friends.
  const actions = [];
  for (const [season, seasonWorksheets] of res.data) {
    for (const [num, worksheet] of seasonWorksheets) {
      for (const course of worksheet.courses) {
        if (course.hidden === null) {
          course.hidden = hiddenCourses[season]?.[course.crn] ?? false;
          actions.push({
            action: 'update',
            season,
            crn: course.crn,
            worksheetNumber: num,
            hidden: course.hidden,
          });
        }
      }
    }
  }
  if (actions.length) {
    const updateRes = await fetchAPI('/user/updateWorksheetCourses', {
      body: actions,
      breadcrumb: {
        category: 'worksheet',
        message: 'Syncing hidden courses',
      },
    });
    // No longer need this data
    if (updateRes) hiddenCoursesStorage.remove();
  } else {
    // There's no data to update, which means it's already synced from another
    // device. We use the "first-wins" strategy and only sync data from the
    // first device that logged in, and assume that one is the primary device.
    hiddenCoursesStorage.remove();
  }
  return res;
}

const userWishlistSchema = z.object({
  data: z.array(
    z.object({
      season: seasonSchema,
      crn: crnSchema,
    }),
  ),
});

export type WishlistItem = { season: Season; crn: Crn };

export async function fetchUserWishlist() {
  return await fetchAPI('/user/wishlist', {
    schema: userWishlistSchema,
    breadcrumb: {
      category: 'user',
      message: 'Fetching user wishlist',
    },
  });
}

const friendsSchema = z.record(
  z.object({
    name: z.string().nullable(),
    worksheets: worksheetsMapSchema,
  }),
);

// Narrower index type
export type FriendRecord = {
  [netId: NetId]: NonNullable<z.infer<typeof friendsSchema>[string]>;
};

export function fetchFriendWorksheets() {
  return fetchAPI('/friends/worksheets', {
    schema: z.object({
      friends: friendsSchema,
      sameCourseIdToCrns: z.record(z.array(z.number())).optional(),
    }),
    breadcrumb: {
      category: 'friends',
      message: 'Fetching friends data',
    },
  });
}

const friendRequestsSchema = z.array(
  z.object({
    netId: netIdSchema,
    name: z.string().nullable(),
  }),
);

export type FriendRequests = z.infer<typeof friendRequestsSchema>;

export function fetchFriendReqs() {
  return fetchAPI('/friends/getRequests', {
    schema: z.object({
      requests: friendRequestsSchema,
    }),
    breadcrumb: {
      category: 'friends',
      message: 'Fetching friend requests',
    },
  });
}

export function fetchOutgoingFriendReqs() {
  return fetchAPI('/friends/getOutgoingRequests', {
    schema: z.object({
      requests: friendRequestsSchema,
    }),
    breadcrumb: {
      category: 'friends',
      message: 'Fetching sent friend requests',
    },
  });
}

const userNamesSchema = z.array(
  z.object({
    netId: netIdSchema,
    first: z.union([z.string(), z.null()]),
    last: z.union([z.string(), z.null()]),
    college: z.union([z.string(), z.null()]),
  }),
);

export type UserNames = z.infer<typeof userNamesSchema>;

export function fetchAllNames() {
  return fetchAPI('/friends/names', {
    schema: z.object({
      names: userNamesSchema,
    }),
    breadcrumb: {
      category: 'friends',
      message: 'Fetching all user names',
    },
  });
}

export function addFriend(friendNetId: NetId) {
  return fetchAPI('/friends/add', {
    body: { friendNetId },
    breadcrumb: {
      category: 'friends',
      message: 'Adding friend',
    },
    // TODO: handleErrorCode
  });
}

export function requestAddFriend(friendNetId: NetId) {
  return fetchAPI('/friends/request', {
    body: { friendNetId },
    breadcrumb: {
      category: 'friends',
      message: 'Requesting friend',
    },
    handleErrorCode(err) {
      switch (err) {
        case 'FRIEND_NOT_FOUND':
          toast.error(`The net ID ${friendNetId} does not exist.`);
          return true;
        case 'ALREADY_SENT_REQUEST':
          toast.error(
            `You already sent a friend request to ${friendNetId}. Wait for them to accept it!`,
          );
          return true;
        default:
          // TODO: handle other errors
          return false;
      }
    },
  });
}

const worksheetDemandSchema = z.object({
  demand: z.number().int().nonnegative(),
});

export async function fetchWorksheetDemand(crn: number, season: string) {
  return fetchAPI(`/demand/worksheet?crn=${crn}&season=${season}`, {
    schema: worksheetDemandSchema,
    breadcrumb: {
      category: 'demand',
      message: 'Fetching worksheet demand',
    },
  });
}

export function removeFriend(friendNetId: string) {
  return fetchAPI('/friends/remove', {
    body: { friendNetId },
    breadcrumb: {
      category: 'friends',
      message: 'Removing friend',
    },
  });
}

export async function checkAuth() {
  const res = await fetchAPI('/auth/check', {
    schema: z.union([
      z.object({
        auth: z.literal(true),
        netId: netIdSchema,
        user: z.object({
          netId: netIdSchema,
          evals: z.boolean(),
          email: z.string().optional(),
          firstName: z.string().optional(),
          lastName: z.string().optional(),
        }),
      }),
      z.object({
        auth: z.literal(false),
        netId: z.null(),
        user: z.null(),
      }),
    ]),
    breadcrumb: {
      category: 'user',
      message: 'Fetching user login status',
    },
  });
  if (!res) {
    Sentry.getCurrentScope().clear();
    return false;
  }
  if (res.auth) Sentry.setUser({ username: res.netId });
  return res.auth;
}

// Saved Searches API

const savedSearchSchema = z.object({
  id: z.number(),
  name: z.string(),
  queryString: z.string(),
  createdAt: z.number(),
});

export type SavedSearch = z.infer<typeof savedSearchSchema>;

export async function fetchSavedSearches() {
  return await fetchAPI(`/savedSearches?_=${Date.now()}`, {
    schema: z.object({
      data: z.array(savedSearchSchema),
    }),
    breadcrumb: {
      category: 'savedSearches',
      message: 'Fetching saved searches',
    },
  });
}

export async function createSavedSearch(name: string, queryString: string) {
  return await fetchAPI('/savedSearches/create', {
    body: { name, queryString },
    schema: savedSearchSchema,
    breadcrumb: {
      category: 'savedSearches',
      message: 'Creating saved search',
    },
    handleErrorCode(err) {
      switch (err) {
        case 'DUPLICATE_NAME':
          toast.error('A saved search with this name already exists');
          return true;
        default:
          return false;
      }
    },
  });
}

export async function deleteSavedSearch(id: number) {
  return await fetchAPI('/savedSearches/delete', {
    body: { id },
    breadcrumb: {
      category: 'savedSearches',
      message: 'Deleting saved search',
    },
    handleErrorCode(err) {
      switch (err) {
        case 'SEARCH_NOT_FOUND':
          toast.error('Saved search not found');
          return true;
        default:
          return false;
      }
    },
  });
}

const colorThemeSchema = z.object({
  id: z.number(),
  name: z.string(),
  colors: z.array(z.string()),
  // Classic, which can't be edited or deleted
  isDefault: z.boolean(),
});

export type ColorTheme = z.infer<typeof colorThemeSchema>;

function handleColorThemeError(err: string) {
  switch (err) {
    case 'TOO_MANY_THEMES':
      toast.error('You can have up to 32 themes');
      return true;
    case 'THEME_NOT_FOUND':
      toast.error('Theme not found');
      return true;
    default:
      return false;
  }
}

export async function fetchColorThemes() {
  return await fetchAPI(`/colorThemes?_=${Date.now()}`, {
    schema: z.object({ data: z.array(colorThemeSchema) }),
    breadcrumb: {
      category: 'colorThemes',
      message: 'Fetching color themes',
    },
  });
}

export async function createColorTheme(name: string, colors: string[]) {
  return await fetchAPI('/colorThemes/create', {
    body: { name, colors },
    schema: colorThemeSchema,
    breadcrumb: {
      category: 'colorThemes',
      message: 'Creating color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

export async function updateColorTheme(
  id: number,
  name: string,
  colors: string[],
) {
  return await fetchAPI('/colorThemes/update', {
    body: { id, name, colors },
    schema: colorThemeSchema,
    breadcrumb: {
      category: 'colorThemes',
      message: 'Updating color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

// `keepColors`: whether worksheets using the theme keep their courses' current
// colors, instead of switching them to the default theme's
export async function deleteColorTheme(id: number, keepColors: boolean) {
  return await fetchAPI('/colorThemes/delete', {
    body: { id, keepColors },
    breadcrumb: {
      category: 'colorThemes',
      message: 'Deleting color theme',
    },
    handleErrorCode: handleColorThemeError,
  });
}

const courseNoteSchema = z.object({ content: z.string() });

export async function fetchCourseNote(sameCourseId: number) {
  return await fetchAPI('/notes/lookup', {
    body: { sameCourseId },
    schema: courseNoteSchema,
    breadcrumb: {
      category: 'notes',
      message: 'Fetching course note',
    },
  });
}

const courseNotesSchema = z.object({
  notes: z.array(
    z.object({
      sameCourseId: z.number(),
      content: z.string(),
      updatedAt: z.number(),
    }),
  ),
});

export type CourseNote = z.infer<typeof courseNotesSchema>['notes'][number];

export async function fetchCourseNotes() {
  const res = await fetchAPI('/notes/list', {
    schema: courseNotesSchema,
    breadcrumb: {
      category: 'notes',
      message: 'Fetching course notes',
    },
  });
  return res?.notes;
}

export async function saveCourseNote(
  sameCourseId: number,
  content: string,
): Promise<boolean> {
  return await fetchAPI('/notes/save', {
    body: { sameCourseId, content },
    sensitiveBody: true,
    breadcrumb: {
      category: 'notes',
      message: 'Saving course note',
    },
    handleErrorCode: () => true,
  });
}
