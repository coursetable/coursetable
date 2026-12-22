import type { ProfilePrivacy } from '../../../queries/api/profile';

export type SaveSetting = (patch: {
  profilePageEnabled?: boolean;
  allowAnonymousProfileView?: boolean;
  privacy?: Partial<ProfilePrivacy>;
}) => Promise<void>;
