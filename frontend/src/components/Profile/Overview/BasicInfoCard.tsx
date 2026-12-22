import { Card } from 'react-bootstrap';
import type { Store } from '../../../store';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

function BasicInfoCard({
  currentUser,
}: {
  readonly currentUser: NonNullable<Store['user']>;
}) {
  const fullName =
    currentUser.firstName && currentUser.lastName
      ? `${currentUser.firstName} ${currentUser.lastName}`
      : null;

  return (
    <Card className={styles.profileCard}>
      <Card.Body className={styles.cardBody}>
        <h3 className={styles.sectionTitle}>Basic Info</h3>
        <div className={styles.infoRow}>
          <TextComponent type="secondary" className={styles.label}>
            Name
          </TextComponent>
          <TextComponent className={styles.value}>
            {fullName || 'Not available'}
          </TextComponent>
        </div>
        <div className={styles.infoRow}>
          <TextComponent type="secondary" className={styles.label}>
            Net ID
          </TextComponent>
          <TextComponent className={styles.value}>
            {currentUser.netId}
          </TextComponent>
        </div>
        <div className={styles.infoRow}>
          <TextComponent type="secondary" className={styles.label}>
            Email
          </TextComponent>
          <TextComponent className={styles.value}>
            {currentUser.email || 'Not available'}
          </TextComponent>
        </div>
        <div className={styles.infoRow}>
          <TextComponent type="secondary" className={styles.label}>
            Class Year
          </TextComponent>
          <TextComponent className={styles.value}>
            {currentUser.year ? String(currentUser.year) : 'Not available'}
          </TextComponent>
        </div>
        {currentUser.school && (
          <div className={styles.infoRow}>
            <TextComponent type="secondary" className={styles.label}>
              School
            </TextComponent>
            <TextComponent className={styles.value}>
              {currentUser.school}
            </TextComponent>
          </div>
        )}
        <div className={styles.infoRow}>
          <TextComponent type="secondary" className={styles.label}>
            Major
          </TextComponent>
          <TextComponent className={styles.value}>
            {currentUser.major || 'Undeclared'}
          </TextComponent>
        </div>
      </Card.Body>
    </Card>
  );
}

export default BasicInfoCard;
