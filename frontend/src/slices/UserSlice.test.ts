import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createUserSlice } from './UserSlice';
import {
  fetchFriendReqs,
  fetchOutgoingFriendReqs,
  fetchFriendWorksheets,
  cancelFriendRequest,
  removeFriend,
  requestAddFriend,
} from '../queries/api';
import type { NetId } from '../queries/graphql-types';
import type { Store } from '../store';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn() } }));
vi.mock('../queries/api', () => ({
  fetchFriendReqs: vi.fn(),
  fetchOutgoingFriendReqs: vi.fn(),
  fetchFriendWorksheets: vi.fn(),
  cancelFriendRequest: vi.fn(),
  removeFriend: vi.fn(),
  requestAddFriend: vi.fn(),
}));

const alice = { netId: 'abc12' as NetId, name: 'Alice' };
const bob = { netId: 'def34' as NetId, name: null };

function harness(initial: Partial<Store> = {}) {
  let state = {} as Store;
  const set = ((patch: Partial<Store>) => {
    state = { ...state, ...patch };
  }) as Parameters<typeof createUserSlice>[0];
  const get = (() => state) as Parameters<typeof createUserSlice>[1];
  state = {
    ...createUserSlice(set, get, {} as Parameters<typeof createUserSlice>[2]),
    ...initial,
  } as Store;
  return () => state;
}

beforeEach(() => vi.resetAllMocks());

describe('friendReqRefresh', () => {
  it('stores incoming and outgoing requests separately', async () => {
    vi.mocked(fetchFriendReqs).mockResolvedValue({ requests: [alice] });
    vi.mocked(fetchOutgoingFriendReqs).mockResolvedValue({ requests: [bob] });
    const state = harness();
    await state().friendReqRefresh();
    expect(state().friendRequests).toEqual([alice]);
    expect(state().outgoingFriendRequests).toEqual([bob]);
  });

  it('keeps incoming requests when the outgoing fetch fails', async () => {
    vi.mocked(fetchFriendReqs).mockResolvedValue({ requests: [alice] });
    vi.mocked(fetchOutgoingFriendReqs).mockResolvedValue(undefined);
    const state = harness();
    await state().friendReqRefresh();
    expect(state().friendRequests).toEqual([alice]);
    expect(state().outgoingFriendRequests).toBeUndefined();
  });
});

describe('requestAddFriend', () => {
  const user = { netId: 'me001' } as Store['user'];

  it('refreshes requests after a successful send', async () => {
    vi.mocked(requestAddFriend).mockResolvedValue(true);
    vi.mocked(fetchFriendReqs).mockResolvedValue({ requests: [] });
    vi.mocked(fetchOutgoingFriendReqs).mockResolvedValue({ requests: [bob] });
    const state = harness({ user });
    await state().requestAddFriend(bob.netId);
    expect(state().outgoingFriendRequests).toEqual([bob]);
  });

  it('does not refresh when the send fails', async () => {
    vi.mocked(requestAddFriend).mockResolvedValue(false);
    const state = harness({ user });
    await state().requestAddFriend(bob.netId);
    expect(fetchOutgoingFriendReqs).not.toHaveBeenCalled();
  });

  it('does not send when the request already came from them', async () => {
    const state = harness({ user, friendRequests: [bob] });
    await state().requestAddFriend(bob.netId);
    expect(requestAddFriend).not.toHaveBeenCalled();
    expect(fetchOutgoingFriendReqs).not.toHaveBeenCalled();
  });
});

describe('cancelFriendRequest', () => {
  it('removes the request and refreshes friends and requests', async () => {
    vi.mocked(cancelFriendRequest).mockResolvedValue(true);
    vi.mocked(fetchFriendWorksheets).mockResolvedValue({ friends: {} });
    vi.mocked(fetchFriendReqs).mockResolvedValue({ requests: [] });
    vi.mocked(fetchOutgoingFriendReqs).mockResolvedValue({ requests: [] });
    const state = harness({ outgoingFriendRequests: [bob] });
    await state().cancelFriendRequest(bob.netId);
    expect(cancelFriendRequest).toHaveBeenCalledWith(bob.netId);
    expect(removeFriend).not.toHaveBeenCalled();
    expect(fetchFriendWorksheets).toHaveBeenCalled();
    expect(state().outgoingFriendRequests).toEqual([]);
  });

  it('refreshes an accepted request without removing the friendship', async () => {
    vi.mocked(cancelFriendRequest).mockResolvedValue(false);
    const friends = { [bob.netId]: { name: bob.name, worksheets: new Map() } };
    vi.mocked(fetchFriendWorksheets).mockResolvedValue({ friends });
    vi.mocked(fetchFriendReqs).mockResolvedValue({ requests: [] });
    vi.mocked(fetchOutgoingFriendReqs).mockResolvedValue({ requests: [] });
    const state = harness({ outgoingFriendRequests: [bob] });
    await state().cancelFriendRequest(bob.netId);
    expect(removeFriend).not.toHaveBeenCalled();
    expect(state().friends).toEqual(friends);
    expect(state().outgoingFriendRequests).toEqual([]);
  });
});
