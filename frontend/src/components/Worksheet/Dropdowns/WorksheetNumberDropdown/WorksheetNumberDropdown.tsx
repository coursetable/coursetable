import { useShallow } from 'zustand/react/shallow';
import WorksheetNumDropdownDesktop from './WorksheetNumDropdownDesktop';
import WorksheetNumDropdownMobile from './WorksheetNumDropdownMobile';
import { useWorksheetNumberOptions } from '../../../../slices/WorksheetSlice';
import { useStore } from '../../../../store';

function WorksheetNumDropdown({ mobile }: { readonly mobile: boolean }) {
  const { viewedSeason, viewedPerson } = useStore(
    useShallow((state) => ({
      viewedSeason: state.viewedSeason,
      viewedPerson: state.viewedPerson,
    })),
  );
  const options = useWorksheetNumberOptions(viewedPerson, viewedSeason);
  return mobile ? (
    <WorksheetNumDropdownMobile options={options} />
  ) : (
    <WorksheetNumDropdownDesktop options={options} />
  );
}

export default WorksheetNumDropdown;
