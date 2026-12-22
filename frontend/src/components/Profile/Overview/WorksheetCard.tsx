import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Card } from 'react-bootstrap';
import { useShallow } from 'zustand/react/shallow';
import { useWorksheetInfo } from '../../../hooks/useFerry';
import type { Option } from '../../../search/searchTypes';
import { useStore } from '../../../store';
import { createCourseModalLink } from '../../../utilities/display';
import { Popout } from '../../Search/Controls/Popout';
import { PopoutSelect } from '../../Search/Controls/PopoutSelect';
import { TextComponent } from '../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../Profile.module.css';
import { alphaSort } from '../profileUtils';

function WorksheetCard() {
  const { worksheets, viewedSeason } = useStore(
    useShallow((state) => ({
      worksheets: state.worksheets,
      viewedSeason: state.viewedSeason,
    })),
  );
  const [searchParams] = useSearchParams();

  const [profileWorksheetNumber, setProfileWorksheetNumber] = useState(
    () => useStore.getState().viewedWorksheetNumber,
  );

  useEffect(() => {
    if (!worksheets) return;
    const seasonWs = worksheets.get(viewedSeason);
    if (!seasonWs) return;
    const globalWs = useStore.getState().viewedWorksheetNumber;
    setProfileWorksheetNumber((cur) => {
      if (seasonWs.has(cur)) return cur;
      if (seasonWs.has(globalWs)) return globalWs;
      const nums = [...seasonWs.keys()].sort((a, b) => a - b);
      return nums.includes(0) ? 0 : (nums[0] ?? 0);
    });
  }, [worksheets, viewedSeason]);

  const {
    loading: profileWorksheetCatalogLoading,
    error: profileWorksheetCatalogError,
    data: profileWorksheetCourses,
  } = useWorksheetInfo(worksheets, viewedSeason, profileWorksheetNumber);

  const worksheetOptions = useMemo(() => {
    if (!worksheets) return [];
    const seasonWorksheets = worksheets.get(viewedSeason);
    const entries = seasonWorksheets ? [...seasonWorksheets.entries()] : [];
    if (!entries.some(([number]) => number === 0)) {
      entries.push([
        0,
        {
          name: 'Main Worksheet',
          courses: [],
        },
      ]);
    }

    return entries
      .sort(([a], [b]) => a - b)
      .map(([number, worksheet]) => ({
        value: number,
        label: worksheet.name,
      }));
  }, [worksheets, viewedSeason]);

  const sortedWorksheetCourses = useMemo(
    () =>
      profileWorksheetCourses
        .filter((course) => !course.hidden)
        .sort((a, b) =>
          alphaSort(a.listing.course.title, b.listing.course.title),
        ),
    [profileWorksheetCourses],
  );

  const selectedWorksheetOption = useMemo(
    () =>
      worksheetOptions.find(
        (option) => option.value === profileWorksheetNumber,
      ) ??
      worksheetOptions[0] ??
      null,
    [worksheetOptions, profileWorksheetNumber],
  );

  const worksheetsLoading = !worksheets || profileWorksheetCatalogLoading;

  return (
    <Card className={styles.profileCard}>
      <Card.Body className={clsx(styles.cardBody, styles.scrollCard)}>
        <h3 className={styles.sectionTitle}>Worksheets</h3>
        {!worksheetsLoading && selectedWorksheetOption && (
          <div className={styles.friendForm}>
            <Popout
              key={selectedWorksheetOption.value}
              buttonText={selectedWorksheetOption.label}
              clearIcon={false}
              fullWidth
            >
              <PopoutSelect<Option<number>, false>
                value={selectedWorksheetOption}
                options={worksheetOptions}
                showControl={false}
                minWidth={0}
                onChange={(option) => {
                  if (option) setProfileWorksheetNumber(option.value);
                }}
              />
            </Popout>
          </div>
        )}
        {worksheetsLoading ? (
          <TextComponent type="secondary">Loading worksheets...</TextComponent>
        ) : profileWorksheetCatalogError ? (
          <TextComponent type="secondary">
            Failed to load worksheet.
          </TextComponent>
        ) : sortedWorksheetCourses.length === 0 ? (
          <TextComponent type="secondary">No courses yet</TextComponent>
        ) : (
          <ul className="ps-3 my-2">
            {sortedWorksheetCourses.map(({ listing, crn }) => (
              <li key={crn}>
                <Link
                  to={createCourseModalLink(listing, searchParams)}
                  className={styles.friendLink}
                >
                  <TextComponent>{listing.course.title}</TextComponent>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card.Body>
    </Card>
  );
}

export default WorksheetCard;
