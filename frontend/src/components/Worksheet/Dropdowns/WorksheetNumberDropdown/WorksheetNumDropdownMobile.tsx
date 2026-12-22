import { DropdownButton, Dropdown } from 'react-bootstrap';
import { useShallow } from 'zustand/react/shallow';
import type { WorksheetNumberOption } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetNumberDropdown components.
import styles from './WorksheetNumberDropdown.module.css';

function WorksheetNumDropdownMobile({
  options,
}: {
  readonly options: { [worksheetNumber: number]: WorksheetNumberOption };
}) {
  const { changeViewedWorksheetNumber, viewedWorksheetNumber } = useStore(
    useShallow((state) => ({
      viewedWorksheetNumber: state.viewedWorksheetNumber,
      changeViewedWorksheetNumber: state.changeViewedWorksheetNumber,
    })),
  );

  return (
    <DropdownButton
      className={styles.dropdownButton}
      variant="primary"
      title={options[viewedWorksheetNumber]?.label ?? 'Worksheet'}
      onSelect={(v) => {
        if (v) changeViewedWorksheetNumber(Number(v));
      }}
    >
      {Object.values(options).map(({ value, label }) => (
        <Dropdown.Item key={value} eventKey={value} className="d-flex">
          <div className="mx-auto">{label}</div>
        </Dropdown.Item>
      ))}
    </DropdownButton>
  );
}

export default WorksheetNumDropdownMobile;
