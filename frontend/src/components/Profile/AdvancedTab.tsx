import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Form } from 'react-bootstrap';
import { useApolloClient } from '@apollo/client';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import { resetCatalogCache } from '../../ferry/ferryCatalogCache';
import { useFerry } from '../../hooks/useFerry';
import { revokeEvaluationsAccess } from '../../queries/api/profile';
import { useStore, type Store } from '../../store';
import { bumpCatalogCacheBustToken } from '../../utilities/catalogCache';
import { createCatalogLink } from '../../utilities/navigation';
import { TextComponent } from '../Typography';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from './Profile.module.css';

function AdvancedTab({
  currentUser,
}: {
  readonly currentUser: NonNullable<Store['user']>;
}) {
  const navigate = useNavigate();
  const { isMobile, isTablet, toggleTutorial, userRefresh, viewedSeason } =
    useStore(
      useShallow((state) => ({
        isMobile: state.isMobile,
        isTablet: state.isTablet,
        toggleTutorial: state.toggleTutorial,
        userRefresh: state.userRefresh,
        viewedSeason: state.viewedSeason,
      })),
    );
  const { requestSeasons } = useFerry();
  const apolloClient = useApolloClient();

  const [catalogRefreshing, setCatalogRefreshing] = useState(false);

  const [revokingEvals, setRevokingEvals] = useState(false);
  const [revokeArmed, setRevokeArmed] = useState(false);
  const [revokeConfirmed, setRevokeConfirmed] = useState(false);

  const handleCatalogCacheRefresh = async () => {
    setCatalogRefreshing(true);
    try {
      bumpCatalogCacheBustToken();
      resetCatalogCache();
      toast.info('Catalog cache cleared. Re-fetching catalog data...');
      await requestSeasons([viewedSeason]);
      toast.success('Catalog data refreshed.');
    } finally {
      setCatalogRefreshing(false);
    }
  };

  const handleRevokeEvaluations = async () => {
    if (!revokeConfirmed) {
      toast.info('Check the confirmation box first.');
      return;
    }
    if (!revokeArmed) {
      setRevokeArmed(true);
      toast.warning('Click "Confirm revoke" to finish.');
      return;
    }
    setRevokeArmed(false);
    setRevokingEvals(true);
    try {
      const res = await revokeEvaluationsAccess();
      if (!res) return;
      await userRefresh();
      await apolloClient.resetStore();
      toast.success('Evaluations access revoked.');
      void navigate('/challenge');
    } finally {
      setRevokingEvals(false);
    }
  };

  return (
    <div className={styles.tabContent}>
      <Card className={styles.profileCard}>
        <Card.Body className={styles.cardBody}>
          <h3 className={styles.sectionTitle}>Advanced Settings</h3>
          <div className={styles.settingsRow}>
            <div className={styles.settingText}>
              <TextComponent>Replay the tutorial</TextComponent>
              <TextComponent type="secondary">
                {isMobile || isTablet
                  ? 'The tutorial covers the catalog and worksheet, and is only available on desktop.'
                  : 'Walks you through the catalog and worksheet again.'}
              </TextComponent>
            </div>
            <Button
              variant="primary"
              size="sm"
              className={styles.settingsButton}
              disabled={isMobile || isTablet}
              onClick={() => {
                toggleTutorial(true);
                void navigate(createCatalogLink());
              }}
            >
              Start tutorial
            </Button>
          </div>
          <div className={styles.settingsRow}>
            <div className={styles.settingText}>
              <TextComponent>Clear cached catalog data</TextComponent>
              <TextComponent type="secondary">
                Forces a re-fetch of the catalog if your browser cached an
                incomplete response.
              </TextComponent>
            </div>
            <Button
              variant="primary"
              size="sm"
              className={styles.settingsButton}
              onClick={handleCatalogCacheRefresh}
              disabled={catalogRefreshing}
            >
              {catalogRefreshing ? 'Refreshing...' : 'Clear cache'}
            </Button>
          </div>
          {currentUser.hasEvals && (
            <div className={styles.settingsRow}>
              <div className={styles.settingText}>
                <TextComponent>Revoke evaluations access</TextComponent>
                <TextComponent type="secondary">
                  You will lose access to evaluation data until access is
                  restored.
                </TextComponent>
                <Form.Check
                  id="revoke-confirm"
                  type="checkbox"
                  label="I understand and want to revoke access."
                  checked={revokeConfirmed}
                  onChange={(event) => {
                    setRevokeConfirmed(event.target.checked);
                    if (!event.target.checked) setRevokeArmed(false);
                  }}
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                className={styles.settingsButton}
                onClick={handleRevokeEvaluations}
                disabled={revokingEvals || !revokeConfirmed}
                style={{
                  cursor:
                    revokingEvals || !revokeConfirmed
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                {revokingEvals
                  ? 'Revoking...'
                  : revokeArmed
                    ? 'Confirm revoke'
                    : 'Revoke access'}
              </Button>
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

export default AdvancedTab;
