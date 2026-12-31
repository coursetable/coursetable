import * as Sentry from '@sentry/react';
import { useApolloClient } from '@apollo/client';
import { toast } from 'sonner';
import type { AcademicCalendarEventsQuery } from '../generated/graphql-types';
import {
  AcademicCalendarEventsDocument,
  useAcademicCalendarEventsQuery,
} from '../queries/graphql-queries';
import type { Season } from '../queries/graphql-types';
import {
  toSeasonCalendar,
  type SeasonCalendar,
} from '../utilities/academicCalendar';
import { toSeasonString } from '../utilities/course';

/** `calendar` is `undefined` if the season has no academic calendar. */
export function useAcademicCalendar(season: Season) {
  const { data, loading, error } = useAcademicCalendarEventsQuery({
    variables: { seasonCode: season },
  });

  const calendar = data && toSeasonCalendar(data.academic_calendar_events);
  return { loading, error, calendar };
}

/**
 * For exports, which need the calendar at the time of the click. If the
 * calendar is unavailable, the returned function reports the error to the user
 * and resolves to `undefined`.
 */
export function useFetchAcademicCalendar() {
  const client = useApolloClient();

  return async (season: Season): Promise<SeasonCalendar | undefined> => {
    try {
      const { data } = await client.query<AcademicCalendarEventsQuery>({
        query: AcademicCalendarEventsDocument,
        variables: { seasonCode: season },
      });

      const calendar = toSeasonCalendar(data.academic_calendar_events);

      if (!calendar) {
        toast.error(
          `Can't construct calendar events for ${toSeasonString(season)}, no academic calendar available.`,
        );
      }

      return calendar;
    } catch (err) {
      Sentry.captureException(err);
      toast.error('Failed to load the academic calendar. Please try again.');

      return undefined;
    }
  };
}
