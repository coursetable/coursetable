import { useEffect, useRef, useState } from 'react';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { MdEdit, MdDelete } from 'react-icons/md';
import { components, type OptionProps } from 'react-select';
import { useShallow } from 'zustand/react/shallow';
import WSNameInput from './WSNameInput';
import { updateWorksheetMetadata } from '../../../../queries/api/worksheets';
import type { WorksheetNumberOption } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';
import WorksheetStatusIcon from '../../WorksheetStatusIcon';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetNumberDropdown components.
import styles from './WorksheetNumberDropdown.module.css';

function WorksheetOption(props: OptionProps<WorksheetNumberOption>) {
  const [isRenamingWorksheet, setIsRenamingWorksheet] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [animateButtonsIn, setAnimateButtonsIn] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);
  const {
    viewedSeason,
    viewedWorksheetNumber,
    changeViewedWorksheetNumber,
    viewedPerson,
  } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedWorksheetNumber: state.viewedWorksheetNumber,
      changeViewedWorksheetNumber: state.changeViewedWorksheetNumber,
      viewedPerson: state.viewedPerson,
    })),
  );

  useEffect(() => {
    if (isConfirmingDelete && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const popup = document.createElement('div');
      popup.className = styles.confirmationPopup!;
      popup.textContent = 'Are you sure?';
      popup.style.position = 'fixed';
      popup.style.top = `${rect.top + rect.height / 2}px`;
      popup.style.left = `${rect.right}px`;
      popup.style.transform = 'translateY(-50%)';
      document.body.appendChild(popup);

      return () => {
        document.body.removeChild(popup);
      };
    }
    return undefined;
  }, [isConfirmingDelete]);

  useEffect(() => {
    if (isConfirmingDelete) {
      requestAnimationFrame(() => {
        setAnimateButtonsIn(true);
      });
    } else {
      setAnimateButtonsIn(false);
    }
  }, [isConfirmingDelete]);

  if (isRenamingWorksheet) {
    return (
      <WSNameInput
        startingInput={props.data.label}
        enterAction={async (newWsName: string) => {
          setIsRenamingWorksheet(false);
          await updateWorksheetMetadata({
            action: 'rename',
            season: viewedSeason,
            worksheetNumber: props.data.value,
            name: newWsName.trim() || 'New Worksheet',
          });
          await worksheetsRefresh();
        }}
        onCancel={() => setIsRenamingWorksheet(false)}
      />
    );
  }

  if (isConfirmingDelete) {
    return (
      <components.Option {...props} className={styles.noPaddingOption}>
        <div className={styles.confirmContainer} ref={containerRef}>
          <div
            className={`${styles.confirmButtons ?? ''} ${
              animateButtonsIn && styles.confirmButtonsVisible
                ? styles.confirmButtonsVisible
                : ''
            }`}
          >
            <button
              type="button"
              className={styles.keepButton}
              onClick={(e) => {
                e.stopPropagation();
                setIsConfirmingDelete(false);
              }}
            >
              Keep
            </button>
            <button
              type="button"
              className={styles.deleteButton}
              onClick={async (e) => {
                e.stopPropagation();
                setIsConfirmingDelete(false);
                await updateWorksheetMetadata({
                  action: 'delete',
                  season: viewedSeason,
                  worksheetNumber: props.data.value,
                });
                if (viewedWorksheetNumber === props.data.value)
                  changeViewedWorksheetNumber(0);
                await worksheetsRefresh();
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </components.Option>
    );
  }

  return (
    <components.Option
      {...props}
      innerProps={{
        ...props.innerProps,
        onClick(e) {
          e.stopPropagation();
          changeViewedWorksheetNumber(props.data.value);
        },
      }}
    >
      <div className={styles.optionContent}>
        {/* Star/Lock/Unlock icon left of Worksheet name */}
        <OverlayTrigger
          placement="left"
          overlay={(overlayProps) => (
            <Tooltip
              id={`worksheet-number-dropdown-${props.data.value}-tooltip`}
              {...overlayProps}
            >
              <span>
                {props.data.value === 0
                  ? 'Main Worksheet'
                  : props.data.isPrivate
                    ? 'Private Worksheet'
                    : 'Public Worksheet'}
              </span>
            </Tooltip>
          )}
        >
          <div>
            {WorksheetStatusIcon(props.data.value, props.data.isPrivate)}
          </div>
        </OverlayTrigger>

        {/* Name of worksheet */}
        <span className={styles.optionName}>{props.data.label}</span>

        {/* Edit/Delete buttons */}
        {props.data.value !== 0 && viewedPerson === 'me' && (
          <div className={styles.iconContainer}>
            <MdEdit
              className={styles.renameWorksheetIcon}
              onClick={(e) => {
                e.stopPropagation();
                setIsRenamingWorksheet(true);
              }}
            />
            <div>
              <MdDelete
                className={styles.deleteWorksheetIcon}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsConfirmingDelete(true);
                }}
              />
            </div>
          </div>
        )}
      </div>
    </components.Option>
  );
}

export default WorksheetOption;
