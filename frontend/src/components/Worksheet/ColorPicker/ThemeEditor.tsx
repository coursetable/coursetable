import React, { useState, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { Button, Form } from 'react-bootstrap';
import chroma from 'chroma-js';
import { HexColorPicker } from 'react-colorful';
import ColorInput from './ColorInput';
import Swatches from './Swatches';
import {
  createColorTheme,
  deleteColorTheme,
  updateColorTheme,
  type ColorTheme,
} from '../../../queries/api/colorThemes';
import { Input } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

export type ThemeDraft = {
  readonly id?: number;
  readonly name: string;
  readonly colors: readonly string[];
};

function ThemeEditor({
  draft,
  usedBy,
  canCopy,
  onCopy,
  onColorsChange,
  onCancel,
  onSaved,
  onDeleted,
}: {
  readonly draft: ThemeDraft;
  readonly usedBy: readonly { key: string; label: string }[];
  readonly canCopy: boolean;
  readonly onCopy: (name: string, colors: readonly string[]) => Promise<void>;
  readonly onColorsChange: (colors: readonly string[]) => void;
  readonly onCancel: () => void;
  readonly onSaved: (theme: ColorTheme) => Promise<void>;
  readonly onDeleted: () => Promise<void>;
}) {
  const [name, setName] = useState(draft.name);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const isNew = draft.id === undefined;
  // Ready to name a new theme right away
  useEffect(() => {
    if (isNew) nameInputRef.current?.focus();
  }, [isNew]);
  const [colors, setColors] = useState(draft.colors);
  const [activeSlot, setActiveSlot] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [keepColors, setKeepColors] = useState(false);

  const setSlotColor = (color: string) => {
    const next = colors.map((c, i) => (i === activeSlot ? color : c));
    setColors(next);
    onColorsChange(next);
  };
  // The API only accepts #rrggbb
  const normalizedColors = () => colors.map((c) => chroma(c).hex('rgb'));

  const save = async () => {
    setBusy(true);
    // Matches the placeholder
    const savedName = name.trim() || 'My theme';
    const saved =
      draft.id === undefined
        ? await createColorTheme(savedName, normalizedColors())
        : await updateColorTheme(draft.id, savedName, normalizedColors());
    if (saved) await onSaved(saved);
    setBusy(false);
  };

  const remove = async (id: number) => {
    setBusy(true);
    if (await deleteColorTheme(id, keepColors)) await onDeleted();
    setBusy(false);
  };

  return (
    <>
      <div className={clsx(styles.themePanelBody, styles.themeEditor)}>
        <Input
          type="text"
          placeholder="My theme"
          aria-label="Theme name"
          maxLength={32}
          ref={nameInputRef}
          value={name}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setName(e.target.value)
          }
        />
        <Swatches
          colors={colors}
          active={activeSlot}
          onSelect={setActiveSlot}
          label={(_, i) => `Edit color ${i + 1}`}
        />
        <HexColorPicker color={colors[activeSlot]} onChange={setSlotColor} />
        <ColorInput color={colors[activeSlot]!} setColor={setSlotColor} />
      </div>
      {confirmingDelete &&
        (usedBy.length > 0 ? (
          // Covers the editor so the affected worksheets can't be missed
          <div
            className={styles.themeDeleteOverlay}
            role="alertdialog"
            aria-labelledby="theme-delete-title"
          >
            <div id="theme-delete-title" className={styles.themePanelHeader}>
              Delete {draft.name}?
            </div>
            <div className={styles.themeDeleteBody}>
              <p>This theme is used by the following worksheets:</p>
              <ul>
                {usedBy.map(({ key, label }) => (
                  <li key={key}>{label}</li>
                ))}
              </ul>
              <p>
                {keepColors
                  ? 'Courses will keep their current colors.'
                  : 'All courses will switch to Classic colors.'}
              </p>
              <Form.Check
                type="switch"
                id="theme-delete-keep-colors-switch"
                label="Keep current colors"
                checked={keepColors}
                onChange={(e) => setKeepColors(e.currentTarget.checked)}
              />
            </div>
            <div className={styles.themeEditorFooter}>
              <div className={styles.themeEditorActions}>
                <button
                  type="button"
                  className={styles.textButton}
                  disabled={busy}
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </button>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => remove(draft.id!)}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p className={styles.themeDeleteWarning}>Delete this theme?</p>
        ))}
      <div className={styles.themeEditorFooter}>
        {draft.id !== undefined && (
          <>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                if (confirmingDelete) void remove(draft.id!);
                else setConfirmingDelete(true);
              }}
            >
              {confirmingDelete ? 'Confirm' : 'Delete'}
            </Button>
            <button
              type="button"
              className={styles.textButton}
              disabled={busy || !canCopy}
              onClick={() =>
                onCopy(name.trim() || draft.name, normalizedColors())
              }
            >
              Copy
            </button>
          </>
        )}
        <div className={styles.themeEditorActions}>
          <button
            type="button"
            className={styles.textButton}
            onClick={onCancel}
          >
            Cancel
          </button>
          <Button variant="primary" disabled={busy} onClick={save}>
            Save
          </Button>
        </div>
      </div>
    </>
  );
}

export default ThemeEditor;
