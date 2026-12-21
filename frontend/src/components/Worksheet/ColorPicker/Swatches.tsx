import clsx from 'clsx';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

function Swatches({
  colors,
  active,
  onSelect,
  label,
}: {
  readonly colors: readonly string[];
  readonly active: number | null;
  readonly onSelect: (slot: number) => void;
  readonly label: (color: string, slot: number) => string;
}) {
  return (
    <div className={styles.presetColors}>
      {colors.map((color, i) => (
        <button
          type="button"
          // Slots are positional and may repeat a color
          key={i}
          className={clsx(
            styles.presetColor,
            i === active && styles.presetColorActive,
          )}
          style={{ background: color }}
          onClick={() => onSelect(i)}
          aria-label={label(color, i)}
          aria-pressed={i === active}
        />
      ))}
    </div>
  );
}

export default Swatches;
