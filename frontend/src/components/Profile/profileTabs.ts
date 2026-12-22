const PROFILE_TAB_KEYS = [
  'overview',
  'settings',
  'wishlist',
  'notes',
  'advanced',
] as const;

export type ProfileTabKey = (typeof PROFILE_TAB_KEYS)[number];

export function isProfileTabKey(key: string): key is ProfileTabKey {
  return PROFILE_TAB_KEYS.includes(key as ProfileTabKey);
}

export function tabParamToActiveKey(tabParam: string | null): ProfileTabKey {
  if (tabParam === 'overview') return 'overview';
  if (tabParam === 'settings') return 'settings';
  if (tabParam === 'wishlist') return 'wishlist';
  if (tabParam === 'notes') return 'notes';
  if (tabParam === 'advanced') return 'advanced';
  return 'overview';
}

export function activeKeyToTabParam(key: ProfileTabKey): string | null {
  if (key === 'overview') return null;
  if (key === 'settings') return 'settings';
  if (key === 'wishlist') return 'wishlist';
  if (key === 'notes') return 'notes';
  return 'advanced';
}
