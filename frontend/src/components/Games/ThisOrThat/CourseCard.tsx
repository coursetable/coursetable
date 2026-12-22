import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import confetti from 'canvas-confetti';
import type { CatalogListing } from '../../../queries/api/catalog';
import { workloadColormap } from '../../../utilities/constants';
import { getWorkloadRatings } from '../../../utilities/course';
import SkillBadge from '../../SkillBadge';
import { RatingBubble, TextComponent } from '../../Typography';
import styles from './CourseCard.module.css';

function CourseCard({
  listing,
  revealed,
  cardState,
  showConfetti,
  onClick,
}: {
  readonly listing: CatalogListing;
  readonly revealed: boolean;
  readonly cardState: 'default' | 'correct' | 'wrong' | 'other';
  readonly showConfetti: boolean;
  readonly onClick?: () => void;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showConfetti || !cardRef.current) return undefined;

    const canvas = document.createElement('canvas');
    canvas.style.cssText =
      'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;pointer-events:none';
    document.body.appendChild(canvas);

    const fire = confetti.create(canvas, { resize: true, useWorker: false });
    const rect = cardRef.current.getBoundingClientRect();

    const opts = {
      particleCount: 40,
      spread: 55,
      startVelocity: 28,
      gravity: 1.2,
      ticks: 80,
      colors: [
        '#468ff2',
        '#f2a046',
        '#63b37b',
        '#f26b8a',
        '#a46bf2',
        '#f2e046',
      ],
    };
    const W = window.innerWidth;
    const H = window.innerHeight;

    void Promise.all([
      fire({
        ...opts,
        angle: 135,
        origin: { x: rect.left / W, y: rect.top / H },
      }),
      fire({
        ...opts,
        angle: 45,
        origin: { x: rect.right / W, y: rect.top / H },
      }),
    ]).then(() => canvas.remove());

    // Stop the animation and drop the canvas if the round advances or the
    // game closes mid-burst
    return () => {
      fire.reset();
      canvas.remove();
    };
  }, [showConfetti]);

  const workloadStat = getWorkloadRatings(listing.course, 'stat');
  const workloadDisplay = getWorkloadRatings(listing.course, 'display');

  const professors = listing.course.course_professors
    .map((cp) => cp.professor.name)
    .join(', ');

  const description = listing.course.description ?? '';
  const allSkillsAreas = [...listing.course.skills, ...listing.course.areas];
  const isClickable = cardState === 'default';

  return (
    <button
      type="button"
      ref={cardRef}
      className={clsx(
        styles.courseCard,
        cardState === 'correct' && styles.correct,
        cardState === 'wrong' && styles.wrong,
        cardState === 'other' && styles.other,
      )}
      onClick={isClickable ? onClick : undefined}
      tabIndex={isClickable ? 0 : -1}
      aria-label={`Select ${listing.course.title} as having the higher workload`}
    >
      {(cardState === 'correct' || cardState === 'wrong') && (
        <div
          className={clsx(
            styles.cardBadge,
            cardState === 'correct'
              ? styles.cardBadgeCorrect
              : styles.cardBadgeWrong,
          )}
        >
          {cardState === 'correct' ? '✓' : '✗'}
        </div>
      )}
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>{listing.course.title}</div>
        <div className={styles.cardMeta}>
          <TextComponent type="tertiary" className={styles.cardCode}>
            {listing.course_code}
          </TextComponent>
          {allSkillsAreas.map((s) => (
            <SkillBadge key={s} skill={s} />
          ))}
        </div>
        {description && (
          <div className={styles.cardDescription}>{description}</div>
        )}
        {professors && (
          <TextComponent type="tertiary" className={styles.cardProfessors}>
            {professors}
          </TextComponent>
        )}
      </div>
      <div className={styles.workloadRow}>
        <TextComponent type="tertiary" className={styles.workloadLabel}>
          Workload
        </TextComponent>
        <RatingBubble
          rating={revealed ? workloadStat : undefined}
          colorMap={workloadColormap}
          className={styles.workloadBubble}
        >
          {revealed ? workloadDisplay : '?'}
        </RatingBubble>
      </div>
    </button>
  );
}

export default CourseCard;
