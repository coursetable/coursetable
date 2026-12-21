import { useCallback, useState } from 'react';
import clsx from 'clsx';
import { Button, Card } from 'react-bootstrap';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import FriendIdentityLink from './FriendIdentityLink';
import type { NetId } from '../../../queries/graphql-types';
import { useStore } from '../../../store';
import { LinkLikeText, TextComponent } from '../../Typography';
import AddFriendDropdown from '../../Worksheet/Dropdowns/AddFriendDropdown/AddFriendDropdown';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

function FriendsCard() {
  const {
    friends,
    friendRequests,
    outgoingFriendRequests,
    removeFriend,
    addFriend,
    cancelFriendRequest,
  } = useStore(
    useShallow((state) => ({
      friends: state.friends,
      friendRequests: state.friendRequests,
      outgoingFriendRequests: state.outgoingFriendRequests,
      removeFriend: state.removeFriend,
      addFriend: state.addFriend,
      cancelFriendRequest: state.cancelFriendRequest,
    })),
  );

  const [showSentRequests, setShowSentRequests] = useState(false);

  const removeFriendWithConfirmation = useCallback(
    (friendNetId: NetId, isRequest: boolean) =>
      new Promise<void>((resolve) => {
        toast.warning(
          <div>
            You are about to {isRequest ? 'decline a request from' : 'remove'}{' '}
            {friendNetId}.
            <br />
            <b>This is irreversible without another friend request.</b>
            <br />
            Do you want to continue?
            <br />
            <LinkLikeText
              className="me-2"
              onClick={async () => {
                await removeFriend(friendNetId, isRequest);
                resolve();
                toast.dismiss(`remove-${friendNetId}`);
              }}
            >
              Yes
            </LinkLikeText>
            <LinkLikeText
              onClick={() => {
                toast.dismiss(`remove-${friendNetId}`);
                resolve();
              }}
            >
              No
            </LinkLikeText>
          </div>,
          { duration: Infinity, id: `remove-${friendNetId}` },
        );
      }),
    [removeFriend],
  );

  const friendsList = friends ? Object.entries(friends) : [];
  const friendRequestsList = friendRequests ?? [];
  const sentRequestsList = outgoingFriendRequests ?? [];
  const friendsLoading = !friends || !friendRequests;

  return (
    <Card className={styles.profileCard}>
      <Card.Body className={clsx(styles.cardBody, styles.scrollCard)}>
        <h3 className={styles.sectionTitle}>Friends</h3>
        <div className={styles.friendForm}>
          <AddFriendDropdown
            mobile={false}
            removeFriend={removeFriendWithConfirmation}
            fullWidth
          />
        </div>

        {friendsLoading && (
          <TextComponent type="secondary">Loading friends...</TextComponent>
        )}

        {!friendsLoading && friendRequestsList.length > 0 && (
          <div className={styles.friendRequests}>
            <TextComponent type="secondary" className={styles.requestsLabel}>
              Incoming requests
            </TextComponent>
            {friendRequestsList.map((request) => (
              <div key={request.netId} className={styles.friendRequestItem}>
                <FriendIdentityLink netId={request.netId} name={request.name} />
                <div className={styles.friendActions}>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      void addFriend(request.netId);
                    }}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      void removeFriendWithConfirmation(request.netId, true);
                    }}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!friendsLoading && sentRequestsList.length > 0 && (
          <div className={styles.friendRequests}>
            <LinkLikeText
              className="align-self-start"
              aria-expanded={showSentRequests}
              onClick={() => setShowSentRequests((show) => !show)}
            >
              {showSentRequests ? 'Hide' : 'Show'} sent requests (
              {sentRequestsList.length})
            </LinkLikeText>
            {showSentRequests &&
              sentRequestsList.map((request) => (
                <div key={request.netId} className={styles.friendRequestItem}>
                  <FriendIdentityLink
                    netId={request.netId}
                    name={request.name}
                  />
                  <div className={styles.friendActions}>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        void cancelFriendRequest(request.netId);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {!friendsLoading && friendsList.length === 0 ? (
          <TextComponent type="secondary" className="mt-1">
            No friends yet
          </TextComponent>
        ) : !friendsLoading ? (
          <div className={styles.friendsList}>
            {friendsList.map(([friendNetId, friendData]) => (
              <div key={friendNetId} className={styles.friendItem}>
                <FriendIdentityLink
                  netId={friendNetId}
                  name={friendData.name}
                />
                <div className={styles.friendActions}>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      void removeFriendWithConfirmation(
                        friendNetId as NetId,
                        false,
                      );
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Card.Body>
    </Card>
  );
}

export default FriendsCard;
