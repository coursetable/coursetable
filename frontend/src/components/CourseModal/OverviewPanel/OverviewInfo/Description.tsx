import { useEffect, useRef, useState } from 'react';
import { IoIosArrowDown } from 'react-icons/io';

import type { CourseInfo } from './overviewInfoTypes';
import { LinkLikeText } from '../../../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the OverviewInfo components.
import styles from './OverviewInfo.module.css';

function Description({ course }: { readonly course: CourseInfo }) {
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el) setClamped(el.scrollHeight > el.clientHeight);
  }, [course.description, expanded]);

  return (
    <>
      <div
        ref={ref}
        className={[styles.description, !expanded && styles.descriptionClamped]
          .filter(Boolean)
          .join(' ')}
      >
        {course.description || 'no description'}
      </div>
      {clamped && !expanded && (
        <div className="d-flex justify-content-center">
          <LinkLikeText
            onClick={() => {
              setExpanded(true);
            }}
            title="Read more"
          >
            <IoIosArrowDown size={20} />
          </LinkLikeText>
        </div>
      )}
    </>
  );
}

export default Description;
