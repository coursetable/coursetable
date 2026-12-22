import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Modal } from 'react-bootstrap';
import chroma from 'chroma-js';
import { toast } from 'sonner';
import CourseCard from './CourseCard';
import {
  type GamePair,
  NUM_ROUNDS,
  getEligibleListings,
  hasEnoughPairs,
  selectPairs,
} from './pairs';
import { useStore } from '../../../store';
import { getWorkloadRatings } from '../../../utilities/course';
import styles from './ThisOrThat.module.css';

const ROUND_TIME_MS = 10_000;
const TIMER_TICK_MS = 100;
const TIMER_RING_RADIUS = 17;
const TIMER_RING_CIRCUMFERENCE = 2 * Math.PI * TIMER_RING_RADIUS;

const timerColormap = chroma.scale(['#f8696b', '#ffeb84']).domain([0, 0.4]);

type Phase =
  | { kind: 'guessing'; roundIndex: number; score: number }
  | {
      kind: 'revealed';
      roundIndex: number;
      score: number;
      correct: boolean;
      picked: 0 | 1 | null;
    }
  | { kind: 'finished'; score: number };

export default function ThisOrThat({
  onClose,
}: {
  readonly onClose: () => void;
}) {
  const searchData = useStore((state) => state.searchData);
  const hasEvals = useStore((state) => Boolean(state.user?.hasEvals));
  const eligible = searchData ? getEligibleListings(searchData) : [];
  const canPlay = hasEvals && hasEnoughPairs(eligible);

  // Start the first round as soon as the game opens; there's no intro screen
  const [phase, setPhase] = useState<Phase>({
    kind: 'guessing',
    roundIndex: 0,
    score: 0,
  });
  const [pairs, setPairs] = useState<GamePair[]>(() =>
    canPlay ? selectPairs(eligible) : [],
  );
  const [results, setResults] = useState<boolean[]>([]);
  const [timer, setTimer] = useState({ round: -1, leftMs: ROUND_TIME_MS });

  const guessingRound =
    canPlay && phase.kind === 'guessing' ? phase.roundIndex : null;

  useEffect(() => {
    if (guessingRound === null) return undefined;
    const deadline = Date.now() + ROUND_TIME_MS;
    const interval = setInterval(() => {
      const leftMs = Math.max(0, deadline - Date.now());
      setTimer({ round: guessingRound, leftMs });
      if (leftMs > 0) return;
      clearInterval(interval);
      setPhase((prev) =>
        prev.kind === 'guessing'
          ? {
              kind: 'revealed',
              roundIndex: prev.roundIndex,
              score: prev.score,
              correct: false,
              picked: null,
            }
          : prev,
      );
    }, TIMER_TICK_MS);
    return () => clearInterval(interval);
  }, [guessingRound]);

  const startGame = () => {
    const newPairs = selectPairs(eligible);
    setPairs(newPairs);
    setResults([]);
    setTimer({ round: -1, leftMs: ROUND_TIME_MS });
    setPhase({ kind: 'guessing', roundIndex: 0, score: 0 });
  };

  const handlePick = (picked: 0 | 1) => {
    if (phase.kind !== 'guessing') return;
    const { roundIndex, score } = phase;
    const pair = pairs[roundIndex]!;
    const wA = getWorkloadRatings(pair[0].course, 'stat')!;
    const wB = getWorkloadRatings(pair[1].course, 'stat')!;
    const correct = (picked === 0 && wA >= wB) || (picked === 1 && wB > wA);
    setPhase({ kind: 'revealed', roundIndex, score, correct, picked });
  };

  const handleNext = () => {
    if (phase.kind !== 'revealed') return;
    const { roundIndex, score, correct } = phase;
    const newScore = score + (correct ? 1 : 0);
    setResults((prev) => [...prev, correct]);
    if (roundIndex === NUM_ROUNDS - 1) {
      setPhase({ kind: 'finished', score: newScore });
    } else {
      setPhase({
        kind: 'guessing',
        roundIndex: roundIndex + 1,
        score: newScore,
      });
    }
  };

  const renderContent = () => {
    // Workload ratings only come with evals, so without access the game
    // can never have enough data, no matter how much of the catalog is loaded
    if (!hasEvals) {
      return (
        <div className={styles.fallbackMsg}>
          <p>This game uses workload ratings from course evaluations.</p>
          <Link to="/challenge" onClick={onClose}>
            Complete the challenge to unlock evaluations →
          </Link>
        </div>
      );
    }
    if (!canPlay) {
      return (
        <div className={styles.fallbackMsg}>
          <p>Browse the catalog first to load course data.</p>
          <Link to="/catalog" onClick={onClose}>
            Go to catalog →
          </Link>
        </div>
      );
    }
    if (phase.kind === 'guessing' || phase.kind === 'revealed') {
      const { roundIndex } = phase;
      const pair = pairs[roundIndex];
      if (!pair) return null;
      const revealed = phase.kind === 'revealed';

      const getCardState = (
        idx: 0 | 1,
      ): 'default' | 'correct' | 'wrong' | 'other' => {
        if (!revealed) return 'default';
        const wA = getWorkloadRatings(pair[0].course, 'stat')!;
        const wB = getWorkloadRatings(pair[1].course, 'stat')!;
        const higherIdx: 0 | 1 = wA >= wB ? 0 : 1;
        if (phase.picked !== null && idx === phase.picked)
          return phase.correct ? 'correct' : 'wrong';

        return idx === higherIdx ? 'correct' : 'other';
      };
      const leftMs = timer.round === roundIndex ? timer.leftMs : ROUND_TIME_MS;
      const timerLeft = leftMs / ROUND_TIME_MS;

      return (
        <>
          <div className={styles.roundLabel}>
            Round {roundIndex + 1} of {NUM_ROUNDS}
          </div>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{
                width: `${((roundIndex + (revealed ? 1 : 0)) / NUM_ROUNDS) * 100}%`,
              }}
            />
          </div>
          <div className={styles.promptRow}>
            <div
              className={styles.timerRing}
              role="timer"
              aria-label={`${Math.ceil(leftMs / 1000)} seconds left`}
            >
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle
                  className={styles.timerTrack}
                  cx="20"
                  cy="20"
                  r={TIMER_RING_RADIUS}
                />
                <circle
                  className={styles.timerArc}
                  cx="20"
                  cy="20"
                  r={TIMER_RING_RADIUS}
                  strokeDasharray={TIMER_RING_CIRCUMFERENCE}
                  strokeDashoffset={TIMER_RING_CIRCUMFERENCE * (1 - timerLeft)}
                  style={{
                    stroke:
                      timerLeft > 0.4
                        ? 'var(--color-primary)'
                        : timerColormap(timerLeft).css(),
                  }}
                />
              </svg>
              <span className={styles.timerCount}>
                {Math.ceil(leftMs / 1000)}
              </span>
            </div>
            <span className={styles.prompt}>
              {revealed && phase.picked === null
                ? "Time's up!"
                : 'Which course has a higher workload?'}
            </span>
            <button
              type="button"
              className={clsx(
                styles.nextBtn,
                !revealed && styles.nextBtnHidden,
              )}
              onClick={handleNext}
              tabIndex={revealed ? 0 : -1}
            >
              {roundIndex === NUM_ROUNDS - 1 ? 'See results' : 'Next →'}
            </button>
          </div>
          <div className={styles.cardsRow}>
            <CourseCard
              listing={pair[0]}
              revealed={revealed}
              cardState={getCardState(0)}
              showConfetti={revealed && phase.correct && phase.picked === 0}
              onClick={() => handlePick(0)}
            />
            <div className={styles.vsLabel}>vs</div>
            <CourseCard
              listing={pair[1]}
              revealed={revealed}
              cardState={getCardState(1)}
              showConfetti={revealed && phase.correct && phase.picked === 1}
              onClick={() => handlePick(1)}
            />
          </div>
        </>
      );
    }
    const { score } = phase;
    const shareScore = async () => {
      try {
        const grid = results
          .map((c) => (c ? '\u{1F7E9}' : '\u{1F7E5}'))
          .join('');
        await navigator.clipboard.writeText(
          `I scored ${score}/${NUM_ROUNDS} on This-or-That, a CourseTable game.\n${grid}\nhttps://coursetable.com/games`,
        );
        toast.success('Copied!');
      } catch (err) {
        console.error('Error copying score to clipboard: ', err);
        toast.error('Failed to copy to clipboard (try manual copy)');
      }
    };

    return (
      <div className={styles.centerScreen}>
        <div className={styles.gameTitle}>This-or-That</div>
        <div className={styles.gameSubtitleSmall}>game over!</div>
        <div className={styles.scoreBig}>
          {score}/{NUM_ROUNDS}
        </div>
        <div className={styles.endActions}>
          <button type="button" className={styles.playBtn} onClick={startGame}>
            Play Again
          </button>
          <button
            type="button"
            className={styles.shareBtn}
            onClick={shareScore}
          >
            Share score
          </button>
        </div>
      </div>
    );
  };

  const compact = !canPlay || phase.kind === 'finished';

  return (
    <Modal
      show
      onHide={onClose}
      centered
      dialogClassName={clsx(styles.dialog, compact && styles.dialogCompact)}
      aria-label="This-or-That game"
    >
      <Modal.Body className={styles.modalBody}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close game"
        >
          ×
        </button>
        {renderContent()}
      </Modal.Body>
    </Modal>
  );
}
