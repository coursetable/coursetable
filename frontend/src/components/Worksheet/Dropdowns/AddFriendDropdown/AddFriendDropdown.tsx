import { useMemo } from 'react';
import AddFriendDropdownDesktop from './AddFriendDropdownDesktop';
import { FriendContext } from './FriendContext';
import type { NetId } from '../../../../queries/graphql-types';
import { useStore } from '../../../../store';

function AddFriendDropdown({
  removeFriend,
  mobile,
  fullWidth = false,
}: {
  readonly removeFriend: (netId: NetId, isRequest: boolean) => Promise<void>;
  readonly mobile: boolean;
  readonly fullWidth?: boolean;
}) {
  const friends = useStore((state) => state.friends);

  const isFriend = useMemo(() => {
    const friendsSet = new Set(Object.keys(friends ?? {}));
    return (netId: NetId) => friendsSet.has(netId);
  }, [friends]);
  const contextValue = useMemo(
    () => ({ removeFriend, isFriend }),
    [removeFriend, isFriend],
  );
  return (
    <FriendContext.Provider value={contextValue}>
      {mobile ? null : <AddFriendDropdownDesktop fullWidth={fullWidth} />}
    </FriendContext.Provider>
  );
}

export default AddFriendDropdown;
