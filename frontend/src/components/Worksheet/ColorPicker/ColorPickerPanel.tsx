import { useRef } from 'react';
import { Tooltip, OverlayTrigger } from 'react-bootstrap';
import { BsFillDice6Fill } from 'react-icons/bs';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { HexColorPicker } from 'react-colorful';
import ColorInput from './ColorInput';
import Swatches from './Swatches';
import type { CourseColor } from '../../../utilities/colorTheme';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the color picker components.
import styles from './ColorPickerButton.module.css';

function ColorPickerPanel({
  color,
  colorIndex,
  onPick,
  presetColors,
  themeName,
  themePanelOpen,
  onRandomize,
  onToggleThemePanel,
}: {
  readonly color: string;
  readonly colorIndex: number | null;
  readonly onPick: (picked: CourseColor) => void;
  readonly presetColors: readonly string[];
  readonly themeName: string;
  readonly themePanelOpen: boolean;
  readonly onRandomize: () => void;
  readonly onToggleThemePanel: () => void;
}) {
  // Anything not picked from the theme's presets is a custom color
  const pickCustom = (newColor: string) =>
    onPick({ color: newColor, colorIndex: null });
  // When `color` changes quickly from outside (e.g. while the theme is
  // edited), react-colorful can echo an older color through onChange. Only
  // take changes while the user is using the picker.
  const usingWheel = useRef(false);
  const stopUsingWheel = () => {
    usingWheel.current = false;
  };
  return (
    <div className={styles.pickerPanel}>
      <div className={styles.pickerSection}>
        {/* Only notices input on react-colorful's own (accessible) sliders */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div
          onPointerDown={() => {
            usingWheel.current = true;
            window.addEventListener('pointerup', stopUsingWheel, {
              once: true,
            });
          }}
          onKeyDown={() => {
            usingWheel.current = true;
          }}
          onKeyUp={stopUsingWheel}
        >
          <HexColorPicker
            color={color}
            onChange={(newColor) => {
              if (usingWheel.current) pickCustom(newColor);
            }}
          />
        </div>
        <ColorInput color={color} setColor={pickCustom} />
      </div>
      <hr className={styles.pickerDivider} />
      <div className={styles.pickerSection}>
        <Swatches
          colors={presetColors}
          active={colorIndex}
          onSelect={(i) => onPick({ color: presetColors[i]!, colorIndex: i })}
          label={(c) => `Set color to ${c}`}
        />
        <div className={styles.themeRow}>
          <button
            type="button"
            className={styles.themeSelector}
            onClick={onToggleThemePanel}
            aria-expanded={themePanelOpen}
            aria-label={`Color theme: ${themeName}`}
          >
            {themePanelOpen ? (
              <FaChevronRight className={styles.themeSelectorChevron} />
            ) : (
              <FaChevronLeft className={styles.themeSelectorChevron} />
            )}
            <span className={styles.themeSelectorName}>{themeName}</span>
          </button>
          <OverlayTrigger
            placement="top"
            overlay={(props) => (
              <Tooltip id="color-picker-randomize-tooltip" {...props}>
                Randomize
              </Tooltip>
            )}
          >
            <button
              type="button"
              className={styles.randomizeButton}
              onClick={onRandomize}
              aria-label="Randomize all colors"
            >
              <BsFillDice6Fill />
            </button>
          </OverlayTrigger>
        </div>
      </div>
    </div>
  );
}

export default ColorPickerPanel;
