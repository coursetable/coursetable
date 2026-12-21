import clsx from 'clsx';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the CalendarEvent components.
import styles from './CalendarEvent.module.css';

export function CalendarEventLines({
  title,
  subtitle,
}: {
  readonly title: string;
  readonly subtitle?: string;
}) {
  return (
    <div className={styles.eventContent}>
      <strong className={clsx(styles.eventLine, styles.courseCodeText)}>
        {title}
      </strong>
      {subtitle !== undefined && (
        <div data-calendar-export-omit="" className={styles.eventLine}>
          <span className={styles.lastUpdatedText}>{subtitle}</span>
        </div>
      )}
    </div>
  );
}
