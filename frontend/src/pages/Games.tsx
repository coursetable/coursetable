import { useState } from 'react';
import clsx from 'clsx';
import { Card, Row } from 'react-bootstrap';
import { TextComponent } from '../components/Typography';
import { suspended } from '../utilities/display';
import styles from './Games.module.css';

const CourseTableGame = suspended(
  () => import('../components/Navbar/CourseTableGame'),
);

type GameCard = {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly cta: string;
} & (
  | { readonly status: 'available'; readonly play: () => void }
  | { readonly status: 'comingSoon'; readonly play?: never }
);

export default function Games() {
  const [showThisOrThat, setShowThisOrThat] = useState(false);

  const games: GameCard[] = [
    {
      id: 'this-or-that',
      title: 'This-or-That',
      subtitle: 'pick the one with a higher workload',
      description:
        'Think fast: you only have ten seconds! There are 10 rounds, and later ones get harder.',
      status: 'available',
      cta: 'Play',
      play: () => setShowThisOrThat(true),
    },
    {
      id: 'placeholder-1',
      title: 'More games',
      subtitle: 'stay tuned',
      description: 'Come back soon for more games!',
      status: 'comingSoon',
      cta: 'Coming soon',
    },
  ];

  return (
    <div className={clsx(styles.container, 'mx-auto')}>
      <h1 className={clsx(styles.title, 'mt-5 mb-1')}>Games</h1>
      <TextComponent type="secondary">
        <p className={clsx(styles.description, 'mb-3 mx-auto')}>
          Take a break from planning your schedule and test what you know about
          Yale courses.
        </p>
      </TextComponent>

      <Row className="mx-auto justify-content-center">
        {games.map((game) => {
          const comingSoon = game.status === 'comingSoon';
          return (
            <div key={game.id} className="col-md-6 col-12 p-2">
              <Card
                className={clsx(styles.card, comingSoon && styles.cardDisabled)}
              >
                <Card.Body className={styles.cardBody}>
                  <h2 className={styles.gameTitle}>{game.title}</h2>
                  <div className={styles.gameSubtitle}>{game.subtitle}</div>
                  <p className={styles.gameDescription}>{game.description}</p>
                  <button
                    type="button"
                    className={styles.playBtn}
                    onClick={game.play}
                    disabled={comingSoon}
                  >
                    {game.cta}
                  </button>
                </Card.Body>
              </Card>
            </div>
          );
        })}
      </Row>

      {showThisOrThat && (
        <CourseTableGame onClose={() => setShowThisOrThat(false)} />
      )}
    </div>
  );
}
