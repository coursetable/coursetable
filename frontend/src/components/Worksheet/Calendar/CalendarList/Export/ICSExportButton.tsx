import saveFile from 'file-saver';
import { useShallow } from 'zustand/react/shallow';
import { useFetchAcademicCalendar } from '../../../../../hooks/useAcademicCalendar';
import ICSIcon from '../../../../../images/ics.svg';
import { useStore } from '../../../../../store';
import { getCalendarEvents } from '../../../../../utilities/calendar';

export default function ICSExportButton() {
  const { worksheetSeason, courses } = useStore(
    useShallow((state) => ({
      worksheetSeason: state.worksheetMemo.getWorksheetSeason(state),
      courses: state.courses,
    })),
  );

  const fetchAcademicCalendar = useFetchAcademicCalendar();

  const exportICS = async () => {
    const seasonCalendar = await fetchAcademicCalendar(worksheetSeason);
    // Error already reported
    if (!seasonCalendar) return;
    const events = getCalendarEvents(
      'ics',
      courses,
      worksheetSeason,
      seasonCalendar,
    );
    // Error already reported
    if (events.length === 0) return;
    const value = `BEGIN:VCALENDAR
CALSCALE:GREGORIAN
VERSION:2.0
BEGIN:VTIMEZONE
TZID:America/New_York
BEGIN:DAYLIGHT
DTSTART:20070311T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
TZNAME:EDT
TZOFFSETFROM:-0500
TZOFFSETTO:-0400
END:DAYLIGHT
BEGIN:STANDARD
DTSTART:20071104T020000
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
TZNAME:EST
TZOFFSETFROM:-0400
TZOFFSETTO:-0500
END:STANDARD
END:VTIMEZONE
${events.join('\n')}
END:VCALENDAR`;
    // Download to user's computer
    const blob = new Blob([value], { type: 'text/calendar;charset=utf-8' });
    saveFile(blob, `${worksheetSeason}_worksheet.ics`);
  };

  return (
    <button
      type="button"
      onClick={() => {
        void exportICS();
      }}
    >
      <img style={{ height: '2rem' }} src={ICSIcon} alt="" />
      &nbsp;&nbsp;Download as ICS
    </button>
  );
}
