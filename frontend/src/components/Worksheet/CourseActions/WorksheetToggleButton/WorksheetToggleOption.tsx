import { Tooltip, OverlayTrigger } from 'react-bootstrap';
import { components, type OptionProps } from 'react-select';
import type { WorksheetNumberOption } from '../../../../slices/WorksheetSlice';
import WorksheetStatusIcon from '../../WorksheetStatusIcon';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetToggleButton components.
import styles from './WorksheetToggleButton.module.css';

function WorksheetToggleOption(props: OptionProps<WorksheetNumberOption>) {
  return (
    <components.Option {...props}>
      <div className={styles.popoutOption}>
        {/* Star/Lock/Unlock Icon in front of worksheet name in options */}
        <OverlayTrigger
          placement="left"
          overlay={(overlayProps) => (
            <Tooltip
              id={`worksheet-toggle-button-${props.data.value}-tooltip`}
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
          {WorksheetStatusIcon(props.data.value, props.data.isPrivate)}
        </OverlayTrigger>
        <span>{props.data.label}</span>
      </div>
    </components.Option>
  );
}

export default WorksheetToggleOption;
