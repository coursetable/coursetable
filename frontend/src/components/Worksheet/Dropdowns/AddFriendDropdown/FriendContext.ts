import { createContext } from 'react';
import type { NetId } from '../../../../queries/graphql-types';

export const FriendContext = createContext<{
  isFriend: (netId: NetId) => boolean;
  removeFriend: (netId: NetId, isRequest: boolean) => Promise<void>;
} | null>(null);
