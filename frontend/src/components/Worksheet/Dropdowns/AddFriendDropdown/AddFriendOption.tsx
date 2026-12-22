import React, { useState, useContext } from 'react';
import { MdPersonAddAlt1, MdPersonRemoveAlt1 } from 'react-icons/md';
import type { OptionProps } from 'react-select';
import { useShallow } from 'zustand/react/shallow';
import type { OptionType } from './addFriendTypes';
import { FriendContext } from './FriendContext';
import type { NetId } from '../../../../queries/graphql-types';
import { useStore } from '../../../../store';
import Spinner from '../../../Spinner';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the AddFriendDropdown components.
import styles from './AddFriendDropdown.module.css';

function AddFriendOption(props: OptionProps<OptionType, false>) {
  const { requestAddFriend, addFriend } = useStore(
    useShallow((state) => ({
      requestAddFriend: state.requestAddFriend,
      addFriend: state.addFriend,
    })),
  );
  const { children, data, innerProps } = props;
  const { removeFriend } = useContext(FriendContext)!;
  const [isLoading, setIsLoading] = useState(false);

  const handler =
    (action: (friendNetId: NetId) => Promise<void>) =>
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsLoading(true);
      try {
        await action(data.value);
      } finally {
        setIsLoading(false);
      }
    };

  if (data.type === 'searchResult') {
    return (
      // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
      <div
        {...innerProps}
        className={styles.friendOption}
        role="button"
        tabIndex={0}
      >
        <span className={styles.friendOptionText}>{children}</span>
        {isLoading ? (
          <Spinner className={styles.spinner} message={undefined} />
        ) : (
          <MdPersonAddAlt1
            className={styles.addFriendIcon}
            onClick={handler(requestAddFriend)}
            title="Send friend request"
          />
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line jsx-a11y/prefer-tag-over-role
    <div
      {...innerProps}
      className={styles.friendOption}
      role="button"
      tabIndex={0}
    >
      <span className={styles.friendOptionText}>{children}</span>
      {isLoading ? (
        <Spinner className={styles.spinner} message={undefined} />
      ) : (
        <>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Decline friend request"
            onClick={handler((id) => removeFriend(id, true))}
          >
            <MdPersonRemoveAlt1 className={styles.removeFriendIcon} />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Accept friend request"
            onClick={handler(addFriend)}
          >
            <MdPersonAddAlt1 className={styles.addFriendIcon} />
          </button>
        </>
      )}
    </div>
  );
}

export default AddFriendOption;
