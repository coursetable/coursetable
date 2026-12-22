import type { ProfilePrivacy } from '../../../queries/api';

export type SaveSetting = (patch: {
  profilePageEnabled?: boolean;
  allowAnonymousProfileView?: boolean;
  privacy?: Partial<ProfilePrivacy>;
}) => Promise<void>;
