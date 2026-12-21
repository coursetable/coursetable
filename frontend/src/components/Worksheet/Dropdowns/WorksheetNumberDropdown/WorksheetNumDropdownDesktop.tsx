import MenuListWithAdd from './MenuListWithAdd';
import WorksheetOption from './WorksheetOption';
import type { WorksheetNumberOption } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';
import { Popout } from '../../../Search/Controls/Popout';
import { PopoutSelect } from '../../../Search/Controls/PopoutSelect';
import WorksheetStatusIcon from '../../WorksheetStatusIcon';

function WorksheetNumDropdownDesktop({
  options,
}: {
  readonly options: { [worksheetNumber: number]: WorksheetNumberOption };
}) {
  const viewedWorksheetNumber = useStore(
    (state) => state.viewedWorksheetNumber,
  );

  return (
    <Popout
      buttonText="Worksheet"
      displayOptionLabel
      selectedOptions={options[viewedWorksheetNumber]}
      clearIcon={false}
      Icon={
        // Star/Lock/Unlock icon in dropdown button
        WorksheetStatusIcon(
          viewedWorksheetNumber,
          options[viewedWorksheetNumber]?.isPrivate,
        )
      }
    >
      <PopoutSelect<WorksheetNumberOption, false>
        value={options[viewedWorksheetNumber]}
        options={Object.values(options)}
        showControl={false}
        minWidth={200}
        components={{
          Option: WorksheetOption,
          MenuList: MenuListWithAdd,
        }}
      />
    </Popout>
  );
}

export default WorksheetNumDropdownDesktop;
