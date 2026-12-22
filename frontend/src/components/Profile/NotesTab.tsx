import { Card } from 'react-bootstrap';
import type { ProfileTabKey } from './profileTabs';
import { suspended } from '../../utilities/display';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from './Profile.module.css';

const MyNotes = suspended(() => import('./MyNotes/MyNotes'));

function NotesTab({ activeTabKey }: { readonly activeTabKey: ProfileTabKey }) {
  return (
    <div className={styles.tabContent}>
      <Card className={styles.profileCard}>
        <Card.Body className={styles.cardBody}>
          <h3 className={styles.sectionTitle}>My Notes</h3>
          {activeTabKey === 'notes' && <MyNotes />}
        </Card.Body>
      </Card>
    </div>
  );
}

export default NotesTab;
