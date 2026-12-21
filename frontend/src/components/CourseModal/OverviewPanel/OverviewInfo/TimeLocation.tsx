import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { BsEyeSlash } from 'react-icons/bs';

import DataField from './DataField';
import LocationText from './LocationText';
import type { CourseInfo } from './overviewInfoTypes';
import type { Season } from '../../../../queries/graphql-types';
import {
  to12HourTime,
  toWeekdaysDisplayString,
} from '../../../../utilities/course';

function TimeLocation({
  course,
  seasonCode,
  hasEvals,
}: {
  readonly course: CourseInfo;
  readonly seasonCode: Season;
  readonly hasEvals: boolean;
}) {
  return (
    <DataField
      name="Meetings"
      value={course.course_meetings.map((session, i) => {
        const locationTexts = [];
        if (session.location && hasEvals) {
          locationTexts.push(session.location.building.code);
          if (session.location.building.building_name)
            locationTexts.push(`(${session.location.building.building_name})`);
          if (session.location.room) locationTexts.push(session.location.room);
        }
        return (
          <div key={i}>
            {toWeekdaysDisplayString(session.days_of_week)}{' '}
            {to12HourTime(session.start_time)}–{to12HourTime(session.end_time)}
            {hasEvals && session.location && (
              <>
                {' '}
                at{' '}
                <LocationText
                  buildingCode={session.location.building.code}
                  seasonCode={seasonCode}
                  url={session.location.building.url}
                >
                  {locationTexts.join(' ')}
                </LocationText>
              </>
            )}
            {!hasEvals && (
              <>
                {' '}
                <OverlayTrigger
                  placement="top"
                  overlay={(props) => (
                    <Tooltip id="overview-location-hidden-tooltip" {...props}>
                      Sign in to see location
                    </Tooltip>
                  )}
                >
                  <span>
                    <BsEyeSlash />
                  </span>
                </OverlayTrigger>
              </>
            )}
          </div>
        );
      })}
    />
  );
}

export default TimeLocation;
