import type { Dispatch, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { Form } from 'react-bootstrap';
import type { SaveSetting } from './settingsTypes';
import type { Store } from '../../../store';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

function ProfilePageSection({
  currentUser,
  profilePageEnabled,
  setProfilePageEnabled,
  allowAnonymousProfileView,
  setAllowAnonymousProfileView,
  savingSettings,
  saveSetting,
}: {
  readonly currentUser: NonNullable<Store['user']>;
  readonly profilePageEnabled: boolean;
  readonly setProfilePageEnabled: Dispatch<SetStateAction<boolean>>;
  readonly allowAnonymousProfileView: boolean;
  readonly setAllowAnonymousProfileView: Dispatch<SetStateAction<boolean>>;
  readonly savingSettings: boolean;
  readonly saveSetting: SaveSetting;
}) {
  return (
    <section className={styles.settingsSection}>
      <TextComponent className={styles.settingsSectionTitle}>
        Profile page
      </TextComponent>
      <TextComponent type="secondary" className={styles.visibilityDisclaimer}>
        {profilePageEnabled ? (
          <>
            Your shareable URL is{' '}
            <Link to={`/u/${currentUser.netId}`}>/u/{currentUser.netId}</Link>
            {allowAnonymousProfileView
              ? '. Anyone can view it.'
              : '. Only signed-in CourseTable users can view it.'}
          </>
        ) : (
          'Your profile page is private.'
        )}
      </TextComponent>
      <Form.Check
        type="switch"
        id="profile-page-enabled"
        className="mb-2"
        label="Show my profile page"
        checked={profilePageEnabled}
        disabled={savingSettings}
        onChange={(event) => {
          const on = event.target.checked;
          setProfilePageEnabled(on);
          if (!on) setAllowAnonymousProfileView(false);
          void saveSetting({ profilePageEnabled: on });
        }}
      />
      <Form.Check
        type="switch"
        id="profile-anonymous-view"
        className="mb-2"
        label="Allow logged-out visitors to view my profile page"
        checked={allowAnonymousProfileView}
        disabled={!profilePageEnabled || savingSettings}
        onChange={(event) => {
          const on = event.target.checked;
          setAllowAnonymousProfileView(on);
          void saveSetting({ allowAnonymousProfileView: on });
        }}
      />
    </section>
  );
}

export default ProfilePageSection;
