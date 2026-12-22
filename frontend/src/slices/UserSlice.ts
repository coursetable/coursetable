import { toast } from 'sonner';
import type { StateCreator } from 'zustand';
import { fetchColorThemes, type ColorTheme } from '../queries/api/colorThemes';
import {
  fetchFriendWorksheets,
  fetchFriendReqs,
  fetchOutgoingFriendReqs,
  addFriend as baseAddFriend,
  requestAddFriend as baseRequestAddFriend,
  removeFriend as baseRemoveFriend,
  type FriendRecord,
  type FriendRequests,
} from '../queries/api/friends';
import { getUserInfo, type UserInfo } from '../queries/api/user';
import {
  fetchUserWorksheets,
  type WishlistItem,
  type UserWorksheets,
  fetchUserWishlist,
} from '../queries/api/worksheets';
import type { NetId } from '../queries/graphql-types';
import type { Store } from '../store';

interface UserState {
  user?: UserInfo;
  worksheets?: UserWorksheets;
  wishlist?: WishlistItem[];
  friendRequests?: FriendRequests;
  outgoingFriendRequests?: FriendRequests;
  friends?: FriendRecord;
  sameCourseIdToCrns?: { [key: string]: number[] };
  colorThemes?: ColorTheme[];
}

interface UserActions {
  userRefresh: () => Promise<void>;
  worksheetsRefresh: () => Promise<void>;
  wishlistRefresh: () => Promise<void>;
  colorThemesRefresh: () => Promise<void>;
  friendRefresh: () => Promise<void>;
  friendReqRefresh: () => Promise<void>;
  addFriend: (friendNetId: NetId) => Promise<void>;
  removeFriend: (friendNetId: NetId, isRequest: boolean) => Promise<void>;
  requestAddFriend: (friendNetId: NetId) => Promise<void>;
  cancelFriendRequest: (friendNetId: NetId) => Promise<void>;
}

export interface UserSlice extends UserState, UserActions {}

export const createUserSlice: StateCreator<Store, [], [], UserSlice> = (
  set,
  get,
) => ({
  user: undefined,
  worksheets: undefined,
  wishlist: undefined,
  friendRequests: undefined,
  outgoingFriendRequests: undefined,
  friends: undefined,
  sameCourseIdToCrns: undefined,
  colorThemes: undefined,
  async userRefresh() {
    const data = await getUserInfo();
    set({ user: data });
  },
  async worksheetsRefresh() {
    const data = await fetchUserWorksheets();
    set({ worksheets: data?.data });
  },
  async wishlistRefresh() {
    const res = await fetchUserWishlist();
    set({ wishlist: res?.data });
  },
  async colorThemesRefresh() {
    const res = await fetchColorThemes();
    set({ colorThemes: res?.data });
  },
  async friendRefresh() {
    const data = await fetchFriendWorksheets();
    set({
      friends: data?.friends,
      sameCourseIdToCrns: data?.sameCourseIdToCrns,
    });
  },
  async friendReqRefresh() {
    const [incoming, outgoing] = await Promise.all([
      fetchFriendReqs(),
      fetchOutgoingFriendReqs(),
    ]);
    set({
      friendRequests: incoming?.requests,
      outgoingFriendRequests: outgoing?.requests,
    });
  },
  async addFriend(friendNetId: NetId) {
    if (await baseAddFriend(friendNetId))
      toast.info(`Added friend: ${friendNetId}`);
    await Promise.all([get().friendRefresh(), get().friendReqRefresh()]);
  },
  async removeFriend(friendNetId: NetId, isRequest: boolean) {
    if (await baseRemoveFriend(friendNetId)) {
      toast.info(
        `${isRequest ? 'Declined request from' : 'Removed friend'} ${friendNetId}`,
      );
    }
    await Promise.all([get().friendRefresh(), get().friendReqRefresh()]);
  },
  async requestAddFriend(friendNetId: NetId) {
    const { user } = get();
    if (!user) {
      toast.error('You are not logged in!');
    } else if (friendNetId === user.netId) {
      toast.error('You cannot request yourself as friend!');
    } else if (get().friends?.[friendNetId]) {
      toast.error(`You are already friends with ${friendNetId}.`);
    } else if (get().friendRequests?.find((x) => x.netId === friendNetId)) {
      toast.error(
        `You already received a friend request from ${friendNetId}. Go approve the request instead!`,
      );
    } else if (await baseRequestAddFriend(friendNetId)) {
      toast.info(`Sent friend request: ${friendNetId}`);
      await get().friendReqRefresh();
    }
  },
  async cancelFriendRequest(friendNetId: NetId) {
    if (await baseRemoveFriend(friendNetId))
      toast.info(`Cancelled friend request to ${friendNetId}`);
    await Promise.all([get().friendRefresh(), get().friendReqRefresh()]);
  },
});
