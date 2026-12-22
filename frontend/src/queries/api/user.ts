import z from 'zod';
import { fetchAPI } from './fetchAPI';
import { API_ENDPOINT } from '../../config';
import { netIdSchema, type NetId } from '../graphql-types';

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
