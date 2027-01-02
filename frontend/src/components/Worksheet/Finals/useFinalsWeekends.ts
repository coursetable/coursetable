import { useStore } from '../../../store';
import { hasWeekendFinals } from '../../../utilities/finalExam';

/** Whether the finals schedule shows weekends, which is set for each season. */
export function useFinalsWeekends() {
  // Opening an exported worksheet doesn't change the viewed season
  const season = useStore(
    (state) => state.exoticWorksheet?.data.season ?? state.viewedSeason,
  );
  const showWeekends = useStore(
    (state) => state.finalsWeekends[season] ?? hasWeekendFinals(season),
  );
  const setFinalsWeekends = useStore((state) => state.setFinalsWeekends);

  return {
    season,
    showWeekends,
    toggleWeekends: () => setFinalsWeekends(season, !showWeekends),
  };
}
