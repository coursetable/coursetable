import clsx from 'clsx';
import {
  Dropdown,
  DropdownButton,
  OverlayTrigger,
  Tooltip,
} from 'react-bootstrap';
import { TbCalendarDown } from 'react-icons/tb';

import GoogleCalendarButton from './GoogleCalendarButton';
import ICSExportButton from './ICSExportButton';
import PNGExportButton from './PNGExportButton';
import URLExportButton from './URLExportButton';
import { useStore } from '../../../../../store';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetCalendarList components.
import styles from '../WorksheetCalendarList.module.css';

function ExportDropdown() {
  const isCalendarView = useStore(
    (state) => state.worksheetView === 'calendar',
  );

  return (
    <OverlayTrigger
      placement="top"
      overlay={(props) => (
        <Tooltip id="worksheet-calendar-export-tooltip" {...props}>
          <span>Export worksheet{isCalendarView && ' calendar'}</span>
        </Tooltip>
      )}
    >
      <DropdownButton
        as="div"
        drop="down"
        align="end"
        title={
          <TbCalendarDown
            className={clsx(styles.icon, styles.calendarIcon)}
            size={22}
          />
        }
        variant="none"
        className={clsx(
          styles.button,
          styles.exportCalendarDropdown,
          'w-100 btn',
        )}
      >
        {isCalendarView && (
          <>
            <Dropdown.Item eventKey="1" as="div">
              <GoogleCalendarButton />
            </Dropdown.Item>
            <Dropdown.Item eventKey="2" as="div">
              <ICSExportButton />
            </Dropdown.Item>
            <Dropdown.Item eventKey="3" as="div">
              <PNGExportButton />
            </Dropdown.Item>
          </>
        )}
        <Dropdown.Item eventKey="4" as="div">
          <URLExportButton />
        </Dropdown.Item>
      </DropdownButton>
    </OverlayTrigger>
  );
}

export default ExportDropdown;
