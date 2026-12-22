import type { MyProfile } from '../../queries/api/profile';

export function nameFieldPlaceholders(
  profile: Pick<
    MyProfile,
    'displayFirstName' | 'displayLastName' | 'firstName' | 'lastName'
  >,
  user: { firstName?: string | null; lastName?: string | null },
) {
  return {
    first:
      profile.displayFirstName ?? profile.firstName ?? user.firstName ?? '',
    last: profile.displayLastName ?? profile.lastName ?? user.lastName ?? '',
  };
}

export const alphaSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: 'base',
  });
