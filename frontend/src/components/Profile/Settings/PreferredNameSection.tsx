import type { Dispatch, SetStateAction } from 'react';
import clsx from 'clsx';
import { Button, Form } from 'react-bootstrap';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';

function PreferredNameSection({
  preferredFirstNameInput,
  setPreferredFirstNameInput,
  placeholderFirstName,
  preferredLastNameInput,
  setPreferredLastNameInput,
  placeholderLastName,
  handleSaveProfileSettings,
  savingProfile,
}: {
  readonly preferredFirstNameInput: string;
  readonly setPreferredFirstNameInput: Dispatch<SetStateAction<string>>;
  readonly placeholderFirstName: string;
  readonly preferredLastNameInput: string;
  readonly setPreferredLastNameInput: Dispatch<SetStateAction<string>>;
  readonly placeholderLastName: string;
  readonly handleSaveProfileSettings: () => Promise<void>;
  readonly savingProfile: boolean;
}) {
  return (
    <>
      <section className={styles.settingsSection}>
        <TextComponent className={styles.settingsSectionTitle}>
          Preferences
        </TextComponent>
        <div
          className={clsx(
            styles.settingsSectionFields,
            styles.settingsSectionFieldsTwoCol,
          )}
        >
          <Form.Group
            controlId="preferredFirstName"
            className={styles.compactField}
          >
            <Form.Label>Preferred first name</Form.Label>
            <Form.Control
              value={preferredFirstNameInput}
              maxLength={20}
              onChange={(event) =>
                setPreferredFirstNameInput(event.target.value)
              }
              placeholder={placeholderFirstName}
            />
          </Form.Group>
          <Form.Group
            controlId="preferredLastName"
            className={styles.compactField}
          >
            <Form.Label>Preferred last name</Form.Label>
            <Form.Control
              value={preferredLastNameInput}
              maxLength={20}
              onChange={(event) =>
                setPreferredLastNameInput(event.target.value)
              }
              placeholder={placeholderLastName}
            />
          </Form.Group>
        </div>
      </section>
      <div className={styles.settingsActions}>
        <Button
          variant="primary"
          onClick={handleSaveProfileSettings}
          disabled={savingProfile}
        >
          {savingProfile ? 'Saving...' : 'Save preferred name'}
        </Button>
      </div>
    </>
  );
}

export default PreferredNameSection;
