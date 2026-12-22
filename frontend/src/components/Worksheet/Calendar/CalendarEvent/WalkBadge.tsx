import React from 'react';
import clsx from 'clsx';
import { BsExclamationTriangleFill } from 'react-icons/bs';
import { FaWalking } from 'react-icons/fa';
import type { WalkBefore } from '../../../../utilities/calendar';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

function WalkBadge({
  walk,
  accentColor,
  badgeTop,
  badgeRef,
  onPressStart,
  onClick,
}: {
  readonly walk: WalkBefore;
  readonly accentColor: string;
  readonly badgeTop: number;
  readonly badgeRef: React.Ref<HTMLButtonElement>;
  readonly onPressStart: () => void;
  readonly onClick: () => void;
}) {
  const availableMinutes = Math.max(0, walk.gapMinutes);
  const hasEnoughTime = walk.minutes <= availableMinutes;

  return (
    <button
      type="button"
      ref={badgeRef}
      className={clsx(
        styles.walkBadge,
        !hasEnoughTime && styles.walkBadgeWarning,
      )}
      data-walk-modal-trigger="true"
      style={
        {
          '--walk-accent': accentColor,
          '--walk-badge-top': `${badgeTop}px`,
        } as React.CSSProperties
      }
      onPointerDown={(e) => {
        e.stopPropagation();
        onPressStart();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
      }}
      aria-label={`Open walking details for ${walk.minutes} minute walk${
        hasEnoughTime ? '' : ', not enough time between classes'
      }`}
    >
      {hasEnoughTime && (
        <span className={styles.walkBadgeIconWrap} aria-hidden>
          <FaWalking className={styles.walkBadgeIcon} />
        </span>
      )}
      <span className={styles.walkBadgeEta}>
        {!hasEnoughTime && (
          <BsExclamationTriangleFill
            className={styles.walkWarningIconChip}
            size={12}
            aria-hidden
          />
        )}
        {walk.minutes} min walk
      </span>
      <span className={styles.walkBadgeOpen} aria-hidden>
        Open
      </span>
    </button>
  );
}

export default WalkBadge;
