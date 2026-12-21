import { useMemo } from 'react';
import clsx from 'clsx';

import { useShallow } from 'zustand/react/shallow';
import type { Season } from '../../../../queries/graphql-types';
import type { Option } from '../../../../search/searchTypes';
import { useStore } from '../../../../store';
import { toSeasonString } from '../../../../utilities/course';
import { Popout } from '../../../Search/Controls/Popout';
import { PopoutSelect } from '../../../Search/Controls/PopoutSelect';
import { formatSeasonOption } from '../../../Search/Controls/SeasonOption';
import styles from './SeasonDropdown.module.css';

function SeasonDropdownDesktop() {
  const { seasonCodes, viewedSeason, changeViewedSeason } = useStore(
    useShallow((state) => ({
      seasonCodes: state.worksheetMemo.getSeasonCodes(state),
      viewedSeason: state.viewedSeason,
      changeViewedSeason: state.changeViewedSeason,
    })),
  );

  const selectedSeason = useMemo(() => {
    if (viewedSeason) {
      return {
        value: viewedSeason,
        label: toSeasonString(viewedSeason),
      };
    }
    return null;
  }, [viewedSeason]);

  return (
    <Popout
      buttonText="Season"
      displayOptionLabel
      maxDisplayOptions={1}
      selectedOptions={selectedSeason}
      clearIcon={false}
    >
      <PopoutSelect<Option<Season>, false>
        value={selectedSeason}
        formatOptionLabel={formatSeasonOption}
        classNames={{
          option: ({ isSelected }) => clsx(isSelected && styles.selectedSeason),
        }}
        options={seasonCodes.map((seasonCode) => ({
          value: seasonCode,
          label: toSeasonString(seasonCode),
        }))}
        onChange={(selectedOption) => {
          changeViewedSeason(selectedOption!.value);
        }}
        showControl={false}
        minWidth={200}
      />
    </Popout>
  );
}

export default SeasonDropdownDesktop;
