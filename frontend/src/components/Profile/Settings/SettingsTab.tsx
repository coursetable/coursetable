import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Card } from 'react-bootstrap';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import PreferredNameSection from './PreferredNameSection';
import ProfilePageSection from './ProfilePageSection';
import VisibilitySection from './VisibilitySection';
import {
  getMyProfile,
  updateMyProfile,
  type ProfilePrivacy,
} from '../../../queries/api/profile';
import { useStore, type Store } from '../../../store';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';
import { nameFieldPlaceholders } from '../profileUtils';

type ProfileSettings = {
  profilePageEnabled: boolean;
  allowAnonymousProfileView: boolean;
  privacy: ProfilePrivacy;
};

function SettingsTab({
  currentUser,
}: {
  readonly currentUser: NonNullable<Store['user']>;
}) {
  const { userRefresh, friendRefresh, friendReqRefresh } = useStore(
    useShallow((state) => ({
      userRefresh: state.userRefresh,
      friendRefresh: state.friendRefresh,
      friendReqRefresh: state.friendReqRefresh,
    })),
  );

  const [preferredFirstNameInput, setPreferredFirstNameInput] = useState('');
  const [preferredLastNameInput, setPreferredLastNameInput] = useState('');
  const [placeholderFirstName, setPlaceholderFirstName] = useState('');
  const [placeholderLastName, setPlaceholderLastName] = useState('');
  const [privacyDraft, setPrivacyDraft] = useState<ProfilePrivacy | null>(null);
  const [profilePageEnabled, setProfilePageEnabled] = useState(true);
  const [allowAnonymousProfileView, setAllowAnonymousProfileView] =
    useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const lastConfirmed = useRef<ProfileSettings | null>(null);

  useEffect(() => {
    void getMyProfile().then((data) => {
      if (!data) return;
      setPreferredFirstNameInput(data.preferredFirstName ?? '');
      setPreferredLastNameInput(data.preferredLastName ?? '');
      setPrivacyDraft(data.privacy);
      setProfilePageEnabled(data.profilePageEnabled);
      setAllowAnonymousProfileView(data.allowAnonymousProfileView);
      lastConfirmed.current = data;
      const { first, last } = nameFieldPlaceholders(data, currentUser);
      setPlaceholderFirstName(first);
      setPlaceholderLastName(last);
    });
  }, [currentUser]);

  const applySettings = (settings: ProfileSettings) => {
    setPrivacyDraft(settings.privacy);
    setProfilePageEnabled(settings.profilePageEnabled);
    setAllowAnonymousProfileView(settings.allowAnonymousProfileView);
    lastConfirmed.current = settings;
  };

  const saveSetting = async (patch: {
    profilePageEnabled?: boolean;
    allowAnonymousProfileView?: boolean;
    privacy?: Partial<ProfilePrivacy>;
  }) => {
    setSavingSettings(true);
    try {
      const updated = await updateMyProfile(patch);
      if (updated) {
        applySettings(updated);
        return;
      }
      const stored = (await getMyProfile()) ?? lastConfirmed.current;
      if (stored) applySettings(stored);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveProfileSettings = async () => {
    if (!privacyDraft) return;
    setSavingProfile(true);
    try {
      const updated = await updateMyProfile({
        preferredFirstName:
          preferredFirstNameInput.trim().length > 0
            ? preferredFirstNameInput.trim()
            : null,
        preferredLastName:
          preferredLastNameInput.trim().length > 0
            ? preferredLastNameInput.trim()
            : null,
      });
      if (!updated) return;
      setPreferredFirstNameInput(updated.preferredFirstName ?? '');
      setPreferredLastNameInput(updated.preferredLastName ?? '');
      const { first, last } = nameFieldPlaceholders(updated, currentUser);
      setPlaceholderFirstName(first);
      setPlaceholderLastName(last);
      await Promise.all([userRefresh(), friendRefresh(), friendReqRefresh()]);
      toast.success('Preferred name updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className={styles.tabContent}>
      <Card className={clsx(styles.profileCard, 'mb-3')}>
        <Card.Body className={clsx(styles.cardBody, styles.settingsCardBody)}>
          {!privacyDraft ? (
            <TextComponent type="secondary">
              Loading profile settings...
            </TextComponent>
          ) : (
            <>
              <PreferredNameSection
                preferredFirstNameInput={preferredFirstNameInput}
                setPreferredFirstNameInput={setPreferredFirstNameInput}
                placeholderFirstName={placeholderFirstName}
                preferredLastNameInput={preferredLastNameInput}
                setPreferredLastNameInput={setPreferredLastNameInput}
                placeholderLastName={placeholderLastName}
                handleSaveProfileSettings={handleSaveProfileSettings}
                savingProfile={savingProfile}
              />
              <ProfilePageSection
                currentUser={currentUser}
                profilePageEnabled={profilePageEnabled}
                setProfilePageEnabled={setProfilePageEnabled}
                allowAnonymousProfileView={allowAnonymousProfileView}
                setAllowAnonymousProfileView={setAllowAnonymousProfileView}
                savingSettings={savingSettings}
                saveSetting={saveSetting}
              />
              <VisibilitySection
                privacyDraft={privacyDraft}
                setPrivacyDraft={setPrivacyDraft}
                savingSettings={savingSettings}
                saveSetting={saveSetting}
              />
            </>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

export default SettingsTab;
