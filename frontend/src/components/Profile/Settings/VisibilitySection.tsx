import type { Dispatch, SetStateAction } from 'react';
import clsx from 'clsx';
import { Form } from 'react-bootstrap';
import type { SaveSetting } from './settingsTypes';
import type { ProfilePrivacy } from '../../../queries/api/profile';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

const visibilityLabels: {
  value: keyof ProfilePrivacy;
  label: string;
}[] = [
  { value: 'nameVisibility', label: 'Name' },
  { value: 'emailVisibility', label: 'Email' },
  { value: 'yearVisibility', label: 'Class Year' },
  { value: 'schoolVisibility', label: 'School' },
  { value: 'majorVisibility', label: 'Major' },
];

const visibilityOptions: {
  value: 'public' | 'friends' | 'self';
  label: string;
}[] = [
  { value: 'public', label: 'Public' },
  { value: 'friends', label: 'Friends' },
  { value: 'self', label: 'Only me' },
];

function VisibilitySection({
  privacyDraft,
  setPrivacyDraft,
  savingSettings,
  saveSetting,
}: {
  readonly privacyDraft: ProfilePrivacy;
  readonly setPrivacyDraft: Dispatch<SetStateAction<ProfilePrivacy | null>>;
  readonly savingSettings: boolean;
  readonly saveSetting: SaveSetting;
}) {
  return (
    <section className={styles.settingsSection}>
      <TextComponent className={styles.settingsSectionTitle}>
        Visibility
      </TextComponent>
      {privacyDraft.nameVisibility !== 'public' && (
        <TextComponent type="secondary" className={styles.visibilityDisclaimer}>
          Because your name is not public, students who are not your friends
          will only see your NetID when you send them a friend request. The same
          applies in the other direction: if someone requests you, you may only
          see their NetID until you are friends, depending on their privacy
          settings.
        </TextComponent>
      )}
      <div className={clsx(styles.settingsSectionFields, styles.privacyGrid)}>
        {visibilityLabels.map(({ value, label }) => (
          <div key={value} className={styles.privacyRow}>
            <TextComponent className={styles.privacyLabel}>
              {label}
            </TextComponent>
            <div className={styles.visibilityOptions}>
              {visibilityOptions.map((option) => {
                const optionId = `${value}-${option.value}`;
                return (
                  <Form.Check
                    key={option.value}
                    inline
                    type="radio"
                    id={optionId}
                    name={`visibility-${value}`}
                    label={option.label}
                    checked={privacyDraft[value] === option.value}
                    disabled={savingSettings}
                    onChange={() => {
                      setPrivacyDraft({
                        ...privacyDraft,
                        [value]: option.value,
                      });
                      void saveSetting({
                        privacy: { [value]: option.value },
                      });
                    }}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default VisibilitySection;
