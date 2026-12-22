import { useState } from 'react';
import { MdPersonRemove } from 'react-icons/md';
import { components as selectComponents, type OptionProps } from 'react-select';
import type { NetId } from '../../../../queries/graphql-types';
import type { Option } from '../../../../search/searchTypes';
import Spinner from '../../../Spinner';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the FriendsDropdown components.
import styles from './FriendsDropdown.module.css';

function FriendOption({
  children,
  ...props
}: OptionProps<Option<NetId | 'me'>>) {
  const [isLoading, setIsLoading] = useState(false);
  // Passed from the PopoutSelect
  const { removeFriend } = props.selectProps as unknown as {
    removeFriend: (netId: NetId, isRequest: boolean) => Promise<void>;
  };
  if (props.data.value === 'me') {
    return (
      <selectComponents.Option {...props}>{children}</selectComponents.Option>
    );
  }
  return (
    <selectComponents.Option {...props}>
      {children}
      {isLoading ? (
        <Spinner className={styles.spinner} message={undefined} />
      ) : (
        <MdPersonRemove
          className={styles.removeFriendIcon}
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsLoading(true);
            await removeFriend(props.data.value as NetId, false);
            setIsLoading(false);
          }}
          title="Remove friend"
        />
      )}
    </selectComponents.Option>
  );
}

export default FriendOption;
