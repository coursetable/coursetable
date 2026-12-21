import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { TextComponent } from '../../Typography';
import { PeopleYaleMoji } from '../../YaleMoji/PeopleYaleMoji';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

function FriendIdentityLink({
  netId,
  name,
}: {
  readonly netId: string;
  readonly name?: string | null;
}) {
  return (
    <Link
      to={`/u/${netId}`}
      className={clsx(styles.friendProfileLink, styles.friendRowLink)}
    >
      <PeopleYaleMoji netId={netId} name={name} />
      <span className={styles.friendIdentityText}>
        <TextComponent className={styles.friendName}>
          {name || netId}
        </TextComponent>
        <TextComponent type="secondary" className={styles.friendNetId}>
          {netId}
        </TextComponent>
      </span>
    </Link>
  );
}

export default FriendIdentityLink;
