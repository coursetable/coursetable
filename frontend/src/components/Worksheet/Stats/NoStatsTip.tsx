import { useId } from 'react';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { MdInfoOutline } from 'react-icons/md';
import { formatter } from './statsListFormatter';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetStats components.
import styles from './WorksheetStats.module.css';

function NoStatsTip({
  coursesWithoutRating,
  coursesWithRating,
  missingLabel = 'ratings',
}: {
  readonly coursesWithoutRating: string[];
  readonly coursesWithRating: number;
  readonly missingLabel?: string;
}) {
  const id = useId();
  return (
    coursesWithoutRating.length > 0 && (
      <OverlayTrigger
        placement="top"
        overlay={(props) => (
          <Tooltip {...props} id={`worksheet-stats-missing-tooltip-${id}`}>
            <small>
              Computed with {coursesWithRating} course
              {coursesWithRating === 1 ? '' : 's'}.{' '}
              {formatter.format(coursesWithoutRating)} ha
              {coursesWithoutRating.length > 1 ? 've' : 's'} no {missingLabel}.
            </small>
          </Tooltip>
        )}
      >
        <span>
          <MdInfoOutline className={styles.infoIcon} />
        </span>
      </OverlayTrigger>
    )
  );
}

export default NoStatsTip;
