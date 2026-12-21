import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Tab, Tabs } from 'react-bootstrap';
import { useShallow } from 'zustand/react/shallow';
import AdvancedTab from '../components/Profile/AdvancedTab';
import NotesTab from '../components/Profile/NotesTab';
import BasicInfoCard from '../components/Profile/Overview/BasicInfoCard';
import FriendsCard from '../components/Profile/Overview/FriendsCard';
import WorksheetCard from '../components/Profile/Overview/WorksheetCard';

// eslint-disable-next-line css-modules/no-unused-class -- Shared by the profile page components.
import styles from '../components/Profile/Profile.module.css';
import ProfileHeader from '../components/Profile/ProfileHeader';
import {
  activeKeyToTabParam,
  isProfileTabKey,
  tabParamToActiveKey,
} from '../components/Profile/profileTabs';
import SettingsTab from '../components/Profile/Settings/SettingsTab';
import WishlistTab from '../components/Profile/WishlistTab';
import { TextComponent } from '../components/Typography';
import { useStore, type Store } from '../store';

const selectProfileStore = (state: Store) => ({
  user: state.user,
  userRefresh: state.userRefresh,
  worksheets: state.worksheets,
  worksheetsRefresh: state.worksheetsRefresh,
  friendRefresh: state.friendRefresh,
  friendReqRefresh: state.friendReqRefresh,
});

function Profile() {
  const {
    user: currentUser,
    userRefresh,
    worksheets,
    worksheetsRefresh,
    friendRefresh,
    friendReqRefresh,
  } = useStore(useShallow(selectProfileStore));

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTabKey = tabParamToActiveKey(searchParams.get('tab'));

  const handleProfileTabSelect = (key: string | null) => {
    if (key === null || !isProfileTabKey(key)) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        const param = activeKeyToTabParam(key);
        if (param === null) next.delete('tab');
        else next.set('tab', param);
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    if (!currentUser) void userRefresh();
  }, [currentUser, userRefresh]);

  useEffect(() => {
    if (!worksheets) void worksheetsRefresh();
  }, [worksheets, worksheetsRefresh]);

  useEffect(() => {
    if (!currentUser) return;
    if (activeTabKey !== 'overview') return;
    void friendRefresh();
    void friendReqRefresh();
  }, [activeTabKey, currentUser, friendRefresh, friendReqRefresh]);

  if (!currentUser) {
    return (
      <div className={clsx(styles.container, 'mx-auto')}>
        <h1 className={clsx(styles.profileHeader, 'mt-5 mb-3')}>Profile</h1>
        <TextComponent type="secondary">Loading...</TextComponent>
      </div>
    );
  }

  return (
    <div className={clsx(styles.container, 'mx-auto')}>
      <ProfileHeader currentUser={currentUser} />

      <Tabs
        activeKey={activeTabKey}
        onSelect={handleProfileTabSelect}
        className={styles.profileTabs}
        variant="tabs"
        transition={false}
      >
        <Tab eventKey="overview" title="Overview">
          <div className={styles.tabContent}>
            <div className={styles.twoColumnLayout}>
              <BasicInfoCard currentUser={currentUser} />
              <FriendsCard />
              <WorksheetCard />
            </div>
          </div>
        </Tab>
        <Tab eventKey="settings" title="Settings">
          <SettingsTab currentUser={currentUser} />
        </Tab>
        <Tab eventKey="wishlist" title="Wishlist">
          <WishlistTab />
        </Tab>
        <Tab eventKey="notes" title="My Notes">
          <NotesTab activeTabKey={activeTabKey} />
        </Tab>
        <Tab eventKey="advanced" title="Advanced">
          <AdvancedTab currentUser={currentUser} />
        </Tab>
      </Tabs>
    </div>
  );
}

export default Profile;
