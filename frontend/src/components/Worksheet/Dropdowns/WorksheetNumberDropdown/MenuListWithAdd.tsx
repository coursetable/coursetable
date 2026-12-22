import { useState } from 'react';
import { components, type MenuListProps } from 'react-select';
import { useShallow } from 'zustand/react/shallow';
import WSNameInput from './WSNameInput';
import { updateWorksheetMetadata } from '../../../../queries/api/worksheets';
import type { WorksheetNumberOption } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetNumberDropdown components.
import styles from './WorksheetNumberDropdown.module.css';

function MenuListWithAdd({
  children,
  ...props
}: MenuListProps<WorksheetNumberOption>) {
  const [isAddingWorksheet, setIsAddingWorksheet] = useState(false);
  const worksheetsRefresh = useStore((state) => state.worksheetsRefresh);
  const { viewedSeason, viewedPerson } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedPerson: state.viewedPerson,
    })),
  );
  const addBtn = isAddingWorksheet ? (
    <WSNameInput
      startingInput="New Worksheet"
      enterAction={async (newWsName: string) => {
        setIsAddingWorksheet(false);
        await updateWorksheetMetadata({
          action: 'add',
          season: viewedSeason,
          name: newWsName.trim() || 'New Worksheet',
        });
        await worksheetsRefresh();
      }}
      onCancel={() => setIsAddingWorksheet(false)}
    />
  ) : (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setIsAddingWorksheet(true);
      }}
      className={styles.addBtn}
    >
      +
    </button>
  );
  return (
    <components.MenuList {...props}>
      {children}
      {viewedPerson === 'me' && addBtn}
    </components.MenuList>
  );
}

export default MenuListWithAdd;
