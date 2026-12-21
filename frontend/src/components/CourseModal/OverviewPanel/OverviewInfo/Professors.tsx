import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import DataField from './DataField';
import type { CourseInfo } from './overviewInfoTypes';
import { useModalHistory } from '../../../../hooks/useModalHistory';
import { createProfModalLink } from '../../../../utilities/display';

function Professors({ course }: { readonly course: CourseInfo }) {
  const { navigate } = useModalHistory();
  const [searchParams] = useSearchParams();
  if (!course.course_professors.length)
    return <DataField name="Professor" value="TBA" />;

  return (
    <DataField
      name="Professor"
      value={course.course_professors.map(({ professor }, index) => (
        <React.Fragment key={professor.name}>
          {index ? ' • ' : ''}
          <Link
            to={createProfModalLink(professor.professor_id, searchParams)}
            onClick={() => {
              navigate(
                'push',
                { type: 'professor', data: professor.professor_id },
                searchParams,
              );
            }}
          >
            {professor.name}
          </Link>
        </React.Fragment>
      ))}
    />
  );
}

export default Professors;
