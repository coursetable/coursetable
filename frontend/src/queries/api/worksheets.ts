import { toast } from 'sonner';
import z from 'zod';
import { fetchAPI } from './fetchAPI';
import { createLocalStorageSlot } from '../../utilities/browserStorage';
import {
  personalBlocksSchema,
  type PersonalBlock,
} from '../../utilities/personalBlock';
import {
  seasonSchema,
  crnSchema,
  type Season,
  type Crn,
} from '../graphql-types';

// Coalesce identical concurrent worksheet updates (e.g., double-clicks).
const inflightWorksheetUpdates = new Map<string, Promise<boolean>>();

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
export const worksheetsMapSchema = z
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
