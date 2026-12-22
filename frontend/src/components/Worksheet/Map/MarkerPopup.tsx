import type { MarkerGroup } from '../../../utilities/map';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the WorksheetMap components.
import styles from './WorksheetMap.module.css';

function MarkerPopup({ group }: { readonly group: MarkerGroup }) {
  return (
    <div className={styles.popupContent}>
      <strong>{group.name}</strong>
      {group.rooms.length > 0 && (
        <div className={styles.popupRooms}>
          Rooms:{' '}
          {group.rooms.length > 3
            ? `${group.rooms.slice(0, 3).join(', ')}…`
            : group.rooms.join(', ')}
        </div>
      )}
      <ul className={styles.popupCourseList}>
        {group.courses.slice(0, 4).map((course) => (
          <li key={`${group.code}-${course.crn}`}>
            {course.listing.course_code}: {course.listing.course.title}
          </li>
        ))}
        {group.courses.length > 4 && <li>+{group.courses.length - 4} more…</li>}
      </ul>
    </div>
  );
}

export default MarkerPopup;
