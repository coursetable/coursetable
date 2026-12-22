import { useEffect, useRef, useState } from 'react';
import { Input } from '../../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetNumberDropdown components.
import styles from './WorksheetNumberDropdown.module.css';

function WSNameInput({
  startingInput,
  enterAction,
  onCancel,
}: {
  readonly startingInput: string;
  readonly enterAction: (newWsName: string) => void;
  readonly onCancel: () => void;
}) {
  const [inputField, setInputField] = useState(startingInput);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!inputRef.current) return;
    inputRef.current.focus();
    requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(0, inputRef.current.value.length);
    });
  }, []);

  return (
    <div className={styles.optionInputContainer}>
      <Input
        className={styles.optionInput}
        type="text"
        value={inputField}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setInputField(e.target.value)
        }
        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            enterAction(inputField);
            setInputField('');
          } else if (e.key === 'Escape') {
            onCancel();
          }
        }}
        onMouseDown={(e: React.MouseEvent<HTMLInputElement>) => {
          e.stopPropagation();
        }}
        onBlur={() => {
          setInputField('');
          onCancel();
        }}
        placeholder="Hit Enter to save"
        ref={inputRef}
        maxLength={64}
      />
    </div>
  );
}

export default WSNameInput;
