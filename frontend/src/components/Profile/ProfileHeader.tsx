import { useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { useYaleMoji } from '../../hooks/useYaleMoji';
import type { Store } from '../../store';
import { UserYaleMoji } from '../YaleMoji/UserYaleMoji';
import YaleMojiLink from '../YaleMoji/YaleMojiLink';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from './Profile.module.css';

function ProfileHeader({
  currentUser,
}: {
  readonly currentUser: NonNullable<Store['user']>;
}) {
  const navigate = useNavigate();
  const { avatar } = useYaleMoji(currentUser.netId);
  return (
    <div className={styles.headerContainer}>
      <UserYaleMoji
        netId={currentUser.netId}
        name={[currentUser.firstName, currentUser.lastName]
          .filter(Boolean)
          .join(' ')}
        className={styles.profileAvatar}
      />
      <h1 className={styles.profileHeader}>Profile</h1>
      <div className={styles.profileActions}>
        {!currentUser.hasEvals && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/challenge')}
          >
            Go to challenge
          </Button>
        )}
        <YaleMojiLink
          href={
            avatar
              ? 'https://yalemoji.com/editor?ref=coursetable'
              : 'https://yalemoji.com/create?ref=coursetable'
          }
          className="btn btn-primary btn-sm"
          target="_blank"
        >
          {avatar ? 'Edit your Yalemoji' : 'Make your Yalemoji'}
        </YaleMojiLink>
      </div>
    </div>
  );
}

export default ProfileHeader;
