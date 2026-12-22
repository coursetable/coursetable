import clsx from 'clsx';
import { Dropdown, DropdownButton } from 'react-bootstrap';

import { useShallow } from 'zustand/react/shallow';
import type { Season } from '../../../../queries/graphql-types';
import { useStore } from '../../../../store';
import { toSeasonString } from '../../../../utilities/course';
import { formatSeasonOption } from '../../../Search/Controls/SeasonOption';
import styles from './SeasonDropdown.module.css';

function SeasonDropdownMobile() {
  const { seasonCodes, viewedSeason, changeViewedSeason } = useStore(
    useShallow((state) => ({
      seasonCodes: state.worksheetMemo.getSeasonCodes(state),
      viewedSeason: state.viewedSeason,
      changeViewedSeason: state.changeViewedSeason,
    })),
  );

  return (
    <DropdownButton
      variant="dark"
      title={toSeasonString(viewedSeason)}
      onSelect={(s) => changeViewedSeason(s as Season)}
    >
      {seasonCodes.map((season) => (
        <Dropdown.Item
          key={season}
          eventKey={season}
          className={clsx(
            'd-flex',
            season === viewedSeason && styles.selectedSeason,
          )}
          // Styling if this is the current season
          style={{
            backgroundColor:
              season === viewedSeason ? 'var(--color-primary)' : '',
          }}
        >
          <div className="mx-auto">
            {formatSeasonOption(
              { value: season, label: toSeasonString(season) },
              { context: 'menu' },
            )}
          </div>
        </Dropdown.Item>
      ))}
    </DropdownButton>
  );
}

export default SeasonDropdownMobile;
