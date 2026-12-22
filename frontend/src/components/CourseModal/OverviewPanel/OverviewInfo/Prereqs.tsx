import { Link, useSearchParams } from 'react-router-dom';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';

import type { CourseInfo } from './overviewInfoTypes';
import type { PrereqLinkInfoQuery } from '../../../../generated/graphql-types';
import { usePrereqLinkInfoQuery } from '../../../../queries/graphql-queries';
import { useStore } from '../../../../store';
import { createCourseModalLink } from '../../../../utilities/display';
import { parsePrereqs } from '../../../../utilities/prereqs';
import type { ModalNavigationFunction } from '../../CourseModal';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the OverviewInfo components.
import styles from './OverviewInfo.module.css';

type PrereqLinkInfo = PrereqLinkInfoQuery['listings'][number];

function Prereqs({
  course,
  season,
  onNavigation,
}: {
  readonly course: CourseInfo;
  readonly season: string;
  readonly onNavigation: ModalNavigationFunction;
}) {
  const user = useStore((state) => state.user);
  const segments = parsePrereqs(course.requirements);
  const [searchParams] = useSearchParams();
  const { data, error, loading } = usePrereqLinkInfoQuery({
    variables: {
      courseCodes:
        segments?.filter((s) => s.type === 'course').map((s) => s.course) ?? [],
      hasEvals: Boolean(user?.hasEvals),
    },
    skip: !segments,
  });
  if (!segments) return null;
  const codeToListings = new Map<string, PrereqLinkInfo[]>();
  if (data) {
    for (const l of data.listings) {
      const codeData = codeToListings.get(l.course_code) ?? [];
      codeData.push(l);
      codeToListings.set(l.course_code, codeData);
    }
    for (const listings of codeToListings.values()) {
      listings.sort((a, b) =>
        b.course.season_code.localeCompare(a.course.season_code),
      );
    }
  }
  return (
    <div className={styles.requirements}>
      {segments.map((s, i) => {
        if (s.type === 'text') return s.text;
        const allInfo = codeToListings.get(s.course);
        // Choose the first listing that was offered *before* this one.
        // We do this instead of showing the latest:
        // - Course codes may be reused, so the latest listing may be incorrect
        // - Syllabus/description may have changed
        // - ...
        // Usually they can still navigate to the latest one from the modal,
        // so it's not a big problem
        const info =
          allInfo?.find((l) => l.course.season_code <= season) ?? allInfo?.[0];
        return (
          <OverlayTrigger
            key={i}
            placement="top"
            overlay={(props) => (
              <Tooltip id={`overview-prereq-${i}-tooltip`} {...props}>
                {s.course}{' '}
                {info
                  ? info.course.title
                  : error
                    ? '(Error)'
                    : loading
                      ? '(Loading)'
                      : '(Not found)'}
              </Tooltip>
            )}
          >
            {info ? (
              <Link
                to={createCourseModalLink(info, searchParams)}
                onClick={() => {
                  onNavigation('push', info, 'overview');
                }}
              >
                {s.text}
              </Link>
            ) : (
              <span className={styles.unavailableLink}>{s.text}</span>
            )}
          </OverlayTrigger>
        );
      })}
    </div>
  );
}

export default Prereqs;
