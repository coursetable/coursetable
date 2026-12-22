import { useMemo } from 'react';
import { HiExternalLink } from 'react-icons/hi';

import DataField from './DataField';
import type { CourseInfo } from './overviewInfoTypes';
import type { CourseModalOverviewDataQuery } from '../../../../generated/graphql-types';
import { toSeasonString } from '../../../../utilities/course';

function Syllabus({
  course,
  sameCourse,
}: {
  readonly course: CourseInfo;
  readonly sameCourse: CourseModalOverviewDataQuery['sameCourse'];
}) {
  const pastSyllabi = useMemo(() => {
    // Remove duplicates by syllabus URL
    const courseBySyllabus = new Map<
      string,
      CourseModalOverviewDataQuery['sameCourse'][number]
    >();
    for (const other of sameCourse) {
      // Some courses have mistakenly put the syllabus URL in the course home
      // URL. Since 2015, no course has a home URL that's not going to Canvas.
      const otherSyllabus = other.syllabus_url ?? other.course_home_url;
      if (otherSyllabus && !courseBySyllabus.has(otherSyllabus))
        courseBySyllabus.set(otherSyllabus, other);
    }
    return [...courseBySyllabus.entries()].sort(
      ([, a], [, b]) =>
        b.season_code.localeCompare(a.season_code, 'en-US') ||
        parseInt(a.section, 10) - parseInt(b.section, 10),
    );
  }, [sameCourse]);
  const syllabusLink = course.syllabus_url ?? course.course_home_url;

  return (
    <div className="mt-2">
      <DataField
        name="Syllabus"
        value={
          syllabusLink ? (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={syllabusLink}
              className="d-flex"
            >
              View syllabus
              <HiExternalLink size={18} className="ms-1 my-auto" />
            </a>
          ) : (
            'N/A'
          )
        }
      />
      <DataField
        name={`Past syllabi (${pastSyllabi.length})`}
        value={
          pastSyllabi.length
            ? pastSyllabi.map(([link, c]) => (
                <a
                  key={`${c.season_code}-${c.section}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={link}
                  className="d-flex"
                >
                  {toSeasonString(c.season_code)} (section {c.section}
                  )
                  <HiExternalLink size={18} className="ms-1 my-auto" />
                </a>
              ))
            : null
        }
        collapsible
        defaultExpanded={pastSyllabi.length < 8}
      />
    </div>
  );
}

export default Syllabus;
