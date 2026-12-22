import React from 'react';
import clsx from 'clsx';
import chroma from 'chroma-js';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

function WalkClassDetails({
  accentColor,
  courseCode,
  courseTitle,
  location,
  time,
  className,
}: {
  readonly accentColor: string;
  readonly courseCode: string;
  readonly courseTitle: string;
  readonly location: string;
  readonly time: string;
  readonly className?: string;
}) {
  const blockColor = chroma(accentColor);
  const textColor =
    chroma.contrast(accentColor, 'white') > 2 ? 'white' : 'black';
  return (
    <div
      className={clsx(styles.walkModalClassBlock, className)}
      style={
        {
          '--walk-class-bg-color': blockColor.alpha(0.85).css(),
          '--walk-class-border-color': blockColor.css(),
          '--walk-class-text-color': textColor,
        } as React.CSSProperties
      }
    >
      <p className={styles.walkModalClassHeading}>
        <strong className={styles.walkModalCourseCode}>{courseCode}</strong>
      </p>
      <span className={styles.walkModalCourseTitle}>{courseTitle}</span>
      <span className={styles.walkModalClassMeta}>{location}</span>
      <span className={styles.walkModalClassMeta}>{time}</span>
    </div>
  );
}

export default WalkClassDetails;
