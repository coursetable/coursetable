import clsx from 'clsx';
import { FaCanadianMapleLeaf } from 'react-icons/fa';
import { FcCloseUpMode } from 'react-icons/fc';
import { IoMdSunny } from 'react-icons/io';

import type { Season } from '../../../queries/graphql-types';
import type { Option } from '../../../search/searchTypes';
import styles from './SeasonOption.module.css';

export function getSeasonTagParts(season: Season, iconSize: number) {
  const seasonNum = Number(season[5]);
  const icon =
    seasonNum === 1 ? (
      <FcCloseUpMode className="my-auto" size={iconSize} />
    ) : seasonNum === 2 ? (
      <IoMdSunny color="#ffaa00" className="my-auto" size={iconSize} />
    ) : (
      <FaCanadianMapleLeaf className="my-auto" size={iconSize} />
    );
  const tagClassName = clsx(styles.seasonTag, {
    [styles.spring!]: seasonNum === 1,
    [styles.summer!]: seasonNum === 2,
    [styles.fall!]: seasonNum === 3,
  });
  return { icon, tagClassName };
}

export function formatSeasonOption(
  { value, label }: Option<Season>,
  { context }: { context: 'menu' | 'value' },
) {
  if (context === 'value') return label;

  const { icon, tagClassName } = getSeasonTagParts(value, 14);
  return (
    <span className={styles.seasonOption}>
      <span
        className={clsx(tagClassName, styles.seasonIcon)}
        aria-hidden="true"
      >
        {icon}
      </span>
      {label}
    </span>
  );
}
