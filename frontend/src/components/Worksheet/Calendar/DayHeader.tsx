import type { HeaderProps } from 'react-big-calendar';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../../store';
import styles from './DayHeader.module.css';

function DayHeader({ date, label }: HeaderProps) {
  const day = date.getDay();
  const { expanded, toggleExpandedDay } = useStore(
    useShallow((state) => ({
      expanded: state.expandedDays.includes(day),
      toggleExpandedDay: state.toggleExpandedDay,
    })),
  );
  return (
    <button
      type="button"
      className={styles.button}
      aria-pressed={expanded}
      onClick={() => toggleExpandedDay(day)}
    >
      {label}
    </button>
  );
}

export default DayHeader;
