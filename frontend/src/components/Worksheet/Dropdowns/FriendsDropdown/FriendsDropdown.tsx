import { useMemo } from 'react';
import FriendsDropdownDesktop from './FriendsDropdownDesktop';
import FriendsDropdownMobile from './FriendsDropdownMobile';
import type { NetId } from '../../../../queries/graphql-types';
import type { Option } from '../../../../search/searchTypes';
import { useStore } from '../../../../store';

function FriendsDropdown({
  mobile,
  removeFriend,
}:
  | {
      readonly mobile: true;
      readonly removeFriend?: never;
    }
  | {
      readonly mobile: false;
      readonly removeFriend: (
        netId: NetId,
        isRequest: boolean,
      ) => Promise<void>;
    }) {
  const friends = useStore((state) => state.friends);
  const viewedPerson = useStore((state) => state.viewedPerson);

  const viewedPersonOption = useMemo(() => {
    // I don't think the second condition is possible
    if (viewedPerson === 'me' || !friends?.[viewedPerson]) return null;
    return {
      value: viewedPerson,
      label: friends[viewedPerson].name ?? viewedPerson,
    };
  }, [viewedPerson, friends]);

  // List of friend options. Initialize with me option
  const options = useMemo(() => {
    if (!friends) return [];
    const options = Object.entries(friends)
      .map(
        ([friendNetId, { name }]): Option<NetId> => ({
          value: friendNetId as NetId,
          label: name ?? friendNetId,
        }),
      )
      .sort((a, b) =>
        a.label.localeCompare(b.label, 'en-US', { sensitivity: 'base' }),
      );
    return options;
  }, [friends]);
  if (mobile) {
    return (
      <FriendsDropdownMobile
        options={options}
        viewedPerson={viewedPersonOption}
      />
    );
  }
  return (
    <FriendsDropdownDesktop
      options={options}
      viewedPerson={viewedPersonOption}
      removeFriend={removeFriend}
    />
  );
}

export default FriendsDropdown;
