import FriendOption from './FriendOption';
import type { NetId } from '../../../../queries/graphql-types';
import type { Option } from '../../../../search/searchTypes';
import { useStore } from '../../../../store';
import { Popout } from '../../../Search/Controls/Popout';
import { PopoutSelect } from '../../../Search/Controls/PopoutSelect';
import { PeopleYaleMoji } from '../../../YaleMoji/PeopleYaleMoji';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the FriendsDropdown components.
import styles from './FriendsDropdown.module.css';

function FriendsDropdownDesktop({
  options,
  viewedPerson,
  removeFriend,
}: {
  readonly options: Option<NetId | 'me'>[];
  readonly viewedPerson: Option<NetId> | null;
  readonly removeFriend: (netId: NetId, isRequest: boolean) => Promise<void>;
}) {
  const changeViewedPerson = useStore((state) => state.changeViewedPerson);
  return (
    <Popout
      buttonText="Friends' courses"
      displayOptionLabel
      selectedOptions={viewedPerson}
      onReset={() => {
        changeViewedPerson('me');
      }}
    >
      <PopoutSelect<Option<NetId | 'me'>, false>
        isClearable
        placeholder="My worksheets"
        value={viewedPerson}
        options={options}
        onChange={(selectedOption) => {
          changeViewedPerson(selectedOption?.value ?? 'me');
        }}
        noOptionsMessage={() => 'No friends found'}
        formatOptionLabel={(option, { context }) =>
          context === 'value' ? (
            option.label
          ) : (
            <span className={styles.friendIdentity}>
              {option.value !== 'me' && (
                <PeopleYaleMoji netId={option.value} name={option.label} />
              )}
              <span>{option.label}</span>
            </span>
          )
        }
        components={{ Option: FriendOption }}
        // @ts-expect-error: Passed to FriendOption
        removeFriend={removeFriend}
      />
    </Popout>
  );
}

export default FriendsDropdownDesktop;
