import { useEffect } from 'react';
import * as Sentry from '@sentry/react';
import { Card, Spinner } from 'react-bootstrap';
import { useWishlist } from '../../hooks/useWishlist';
import { TextComponent } from '../Typography';
import WishlistItems from '../Wishlist/WishlistItems';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from './Profile.module.css';

function WishlistTab() {
  const { wishlistLoading, wishlistError, wishlistCourses } = useWishlist();

  useEffect(() => {
    if (wishlistError) Sentry.captureException(wishlistError);
  }, [wishlistError]);

  return (
    <div className={styles.tabContent}>
      <Card className={styles.profileCard}>
        <Card.Body className={styles.cardBody}>
          <h3 className={styles.sectionTitle}>Wishlist</h3>
          <TextComponent type="secondary" className={styles.wishlistIntro}>
            Courses you bookmark appear here. Use the bookmark icon on a course
            to add or remove them.
          </TextComponent>
          {wishlistError ? (
            <TextComponent type="secondary">
              Couldn&apos;t load your wishlist. Try again later.
            </TextComponent>
          ) : wishlistLoading ? (
            <div className="d-flex justify-content-center py-5">
              <Spinner animation="border" aria-label="Loading wishlist" />
            </div>
          ) : (
            <WishlistItems
              data={wishlistCourses}
              courseLinkClassName={styles.friendLink}
            />
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

export default WishlistTab;
