import { useState } from 'react';
import clsx from 'clsx';
import { CloseButton } from 'react-bootstrap';
import { FaPlus } from 'react-icons/fa6';
import { useShallow } from 'zustand/react/shallow';
import ThemeEditor, { type ThemeDraft } from './ThemeEditor';
import ThemeOption from './ThemeOption';
import {
  createColorTheme,
  type ColorTheme,
} from '../../../queries/api/colorThemes';
import { useStore } from '../../../store';
import { toSeasonString } from '../../../utilities/course';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

// Matches the API's limit
const MAX_THEMES = 32;

function ThemePanel({
  themes,
  selectedTheme,
  onSelect,
  onClose,
}: {
  readonly themes: readonly ColorTheme[];
  readonly selectedTheme: ColorTheme;
  readonly onSelect: (id: number) => void;
  readonly onClose: () => void;
}) {
  const {
    worksheets,
    colorThemesRefresh,
    worksheetsRefresh,
    updateColorPickerDraft,
  } = useStore(
    useShallow((state) => ({
      worksheets: state.worksheets,
      colorThemesRefresh: state.colorThemesRefresh,
      worksheetsRefresh: state.worksheetsRefresh,
      updateColorPickerDraft: state.updateColorPickerDraft,
    })),
  );
  const [copying, setCopying] = useState(false);
  const [draft, setDraft] = useState<ThemeDraft | null>(null);

  const closeEditor = () => {
    setDraft(null);
    // Stop previewing the edited colors
    updateColorPickerDraft({ editedTheme: undefined });
  };

  const canAdd = themes.length < MAX_THEMES && !copying;

  const copyTheme = async (name: string, colors: readonly string[]) => {
    setCopying(true);
    const created = await createColorTheme(`${name} (copy)`.slice(0, 32), [
      ...colors,
    ]);
    if (created) await colorThemesRefresh();
    setCopying(false);
    closeEditor();
  };

  // The worksheets (in any season, newest first) that use a theme
  const worksheetsUsing = (id: number) =>
    [...(worksheets ?? [])]
      .sort(([a], [b]) => b.localeCompare(a))
      .flatMap(([season, seasonWorksheets]) =>
        [...seasonWorksheets]
          .filter(([, ws]) => ws.colorThemeId === id)
          .map(([worksheetNumber, ws]) => ({
            key: `${season}-${worksheetNumber}`,
            label: `${toSeasonString(season)} – ${ws.name}`,
          })),
      );

  // Saving or deleting a theme also recolors the worksheets using it
  const refresh = () =>
    Promise.all([colorThemesRefresh(), worksheetsRefresh()]);

  const title = draft
    ? draft.id === undefined
      ? 'New theme'
      : 'Edit theme'
    : 'Themes';

  return (
    <section className={styles.themePanel} aria-label={title}>
      <div className={styles.themePanelHeader}>
        <span>{title}</span>
        <CloseButton onClick={onClose} aria-label="Close themes" />
      </div>
      {draft ? (
        <ThemeEditor
          key={draft.id ?? 'new'}
          draft={draft}
          usedBy={draft.id === undefined ? [] : worksheetsUsing(draft.id)}
          canCopy={canAdd}
          onCopy={copyTheme}
          onColorsChange={(colors) => {
            // Preview an existing theme's edit on worksheets using it
            if (draft.id !== undefined)
              updateColorPickerDraft({ editedTheme: { id: draft.id, colors } });
          }}
          onCancel={closeEditor}
          onSaved={async (saved) => {
            await refresh();
            onSelect(saved.id);
            closeEditor();
          }}
          onDeleted={async () => {
            await refresh();
            closeEditor();
          }}
        />
      ) : (
        <div className={styles.themePanelBody}>
          <div className={styles.themeList}>
            {themes.map((theme) => (
              <ThemeOption
                key={theme.id}
                theme={theme}
                selected={theme.id === selectedTheme.id}
                onSelect={() => onSelect(theme.id)}
                onEdit={() => setDraft(theme)}
              />
            ))}
            {canAdd && (
              <button
                type="button"
                className={clsx(styles.themeOption, styles.themeNew)}
                // Start from whatever theme is selected
                onClick={() =>
                  setDraft({ name: '', colors: selectedTheme.colors })
                }
              >
                <FaPlus />
                New theme
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default ThemePanel;
