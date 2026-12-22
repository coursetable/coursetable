import { useState, useContext } from 'react';
import { MdPersonAddAlt1 } from 'react-icons/md';
import {
  components as selectComponents,
  type SingleValueProps,
} from 'react-select';
import type { OptionType } from './addFriendTypes';
import { FriendContext } from './FriendContext';
import { useStore } from '../../../../store';
import Spinner from '../../../Spinner';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the AddFriendDropdown components.
import styles from './AddFriendDropdown.module.css';

function AddFriendSingleValue(props: SingleValueProps<OptionType, false>) {
  const { children, data } = props;
  const requestAddFriend = useStore((state) => state.requestAddFriend);
  const { isFriend } = useContext(FriendContext)!;
  const [isLoading, setIsLoading] = useState(false);

  // Check if the selected value is a friend request or a search result that
  // can be added
  const isAddable = data.type === 'searchResult' && !isFriend(data.value);

  return (
    <selectComponents.SingleValue {...props}>
      {children}
      {isAddable &&
        (isLoading ? (
          <Spinner className={styles.spinner} message={undefined} />
        ) : (
          <MdPersonAddAlt1
            className={styles.addFriendIcon}
            onClick={async (e) => {
              e.stopPropagation(); // Prevent event from bubbling to the main select handler
              setIsLoading(true);
              try {
                await requestAddFriend(data.value);
              } finally {
                setIsLoading(false);
              }
            }}
            title="Send friend request"
          />
        ))}
    </selectComponents.SingleValue>
  );
}

export default AddFriendSingleValue;
