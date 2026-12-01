import { useState } from 'react';
import clsx from 'clsx';
import { Card, Row } from 'react-bootstrap';
import type { IconType } from 'react-icons';
import { GiScales, GiHourglass } from 'react-icons/gi';
import { TextComponent } from '../components/Typography';
import { suspended } from '../utilities/display';
import styles from './Games.module.css';

const CourseTableGame = suspended(
  () => import('../components/Navbar/CourseTableGame'),
);

type GameCard = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: IconType;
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
      description:
        'Can you figure out which of two Yale courses has the heavier workload?',
      icon: GiScales,
      status: 'available',
      cta: 'Play',
      play: () => setShowThisOrThat(true),
    },
    {
      id: 'placeholder-1',
      title: 'More games',
      description: 'Come back soon for more games!',
      icon: GiHourglass,
      status: 'comingSoon',
      cta: 'Coming soon',
    },
    {
      id: 'placeholder-2',
      title: 'More games',
      description: 'Come back soon for more games!',
      icon: GiHourglass,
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

      <Row className="mx-auto">
        {games.map((game) => {
          const Icon = game.icon;
          const comingSoon = game.status === 'comingSoon';
          return (
            <div key={game.id} className="col-md-4 col-sm-6 col-12 p-2">
              <Card
                className={clsx(styles.card, comingSoon && styles.cardDisabled)}
              >
                <Card.Body className={clsx(styles.cardBody, 'p-3')}>
                  <div className={styles.cardIcon} aria-hidden="true">
                    <Icon size={28} />
                  </div>
                  <Card.Title className="mb-1">
                    <TextComponent type={comingSoon ? 'tertiary' : 'primary'}>
                      {game.title}
                    </TextComponent>
                  </Card.Title>
                  <Card.Text className="mb-3">
                    <TextComponent type="secondary">
                      {game.description}
                    </TextComponent>
                  </Card.Text>
                  <button
                    type="button"
                    className={clsx(styles.cta, 'btn')}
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
