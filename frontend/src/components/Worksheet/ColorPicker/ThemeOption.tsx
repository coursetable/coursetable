import clsx from 'clsx';
import { MdEdit } from 'react-icons/md';
import type { ColorTheme } from '../../../queries/api/colorThemes';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

function ThemeOption({
  theme,
  selected,
  onSelect,
  onEdit,
}: {
  readonly theme: ColorTheme;
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly onEdit: () => void;
}) {
  return (
    <div className={styles.themeOptionRow}>
      <button
        type="button"
        className={clsx(
          styles.themeOption,
          selected && styles.themeOptionSelected,
        )}
        onClick={onSelect}
        aria-pressed={selected}
      >
        <span className={styles.themeOptionName}>{theme.name}</span>
        <span className={styles.themeSwatches}>
          {/* Every other color gives a spread of both rows */}
          {theme.colors
            .filter((_, i) => i % 2 === 0)
            .map((c, i) => (
              <span
                // Themes may repeat a color
                key={i}
                className={styles.themeSwatch}
                style={{ background: c }}
              />
            ))}
        </span>
      </button>
      {/* The default theme can't be edited */}
      {!theme.isDefault && (
        <button
          type="button"
          className={styles.inlineButton}
          onClick={onEdit}
          aria-label={`Edit ${theme.name}`}
        >
          <MdEdit />
        </button>
      )}
    </div>
  );
}

export default ThemeOption;
