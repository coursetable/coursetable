import { useMemo, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import AddFriendOption from './AddFriendOption';
import AddFriendSingleValue from './AddFriendSingleValue';
import type { OptionType } from './addFriendTypes';
import { FriendContext } from './FriendContext';
import { searchProfiles } from '../../../../queries/api/profile';
import { useStore } from '../../../../store';
import { Popout } from '../../../Search/Controls/Popout';
import { PopoutSelect } from '../../../Search/Controls/PopoutSelect';
import { PeopleYaleMoji } from '../../../YaleMoji/PeopleYaleMoji';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the AddFriendDropdown components.
import styles from './AddFriendDropdown.module.css';

function AddFriendDropdownDesktop({
  fullWidth,
}: {
  readonly fullWidth: boolean;
}) {
  const { user, friendRequests } = useStore(
    useShallow((state) => ({
      user: state.user,
      friendRequests: state.friendRequests,
    })),
  );
  const navigate = useNavigate();
  const { isFriend } = useContext(FriendContext)!;
  const [searchResults, setSearchResults] = useState<OptionType[]>([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (searchText.length < 2) {
      setSearchResults([]);
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setIsLoading(true);
    const timeoutId = setTimeout(() => {
      void (async () => {
        try {
          const data = await searchProfiles(searchText, 20);
          if (cancelled) return;
          const nextResults =
            data?.profiles
              .filter(
                (profile) =>
                  profile.netId !== user?.netId && !isFriend(profile.netId),
              )
              .map(
                (profile): OptionType => ({
                  value: profile.netId,
                  label: profile.displayName
                    ? `${profile.displayName} (${profile.netId})`
                    : profile.netId,
                  type: 'searchResult',
                }),
              ) ?? [];
          setSearchResults(nextResults);
        } finally {
          if (!cancelled) setIsLoading(false);
        }
      })();
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [isFriend, searchText, user?.netId]);
  const friendRequestOptions = useMemo(
    (): OptionType[] =>
      friendRequests?.map((request) => ({
        value: request.netId,
        label: request.name ?? request.netId,
        type: 'incomingRequest',
      })) || [],
    [friendRequests],
  );

  return (
    <Popout
      buttonText="Add friend"
      notifications={friendRequests?.length}
      fullWidth={fullWidth}
    >
      <PopoutSelect
        placeholder="Enter friend's name"
        minWidth={fullWidth ? 0 : 400}
        classNames={{ group: () => styles.group! }}
        options={[
          { label: 'Search results', options: searchResults },
          { label: 'Incoming requests', options: friendRequestOptions },
        ]}
        isLoading={isLoading}
        loadingMessage={() => 'Loading names...'}
        noOptionsMessage={() =>
          searchText.length < 2
            ? 'Type at least 2 characters to search'
            : 'No results found'
        }
        onInputChange={setSearchText}
        formatOptionLabel={(option) => (
          <span className={styles.friendIdentity}>
            <PeopleYaleMoji netId={option.value} name={option.label} />
            <span>{option.label}</span>
          </span>
        )}
        onChange={(option) => {
          if (!option) return;
          void navigate(`/u/${option.value}`);
        }}
        components={{
          Option: AddFriendOption,
          SingleValue: AddFriendSingleValue,
        }}
      />
    </Popout>
  );
}

export default AddFriendDropdownDesktop;
