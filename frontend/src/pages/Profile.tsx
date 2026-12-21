import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import clsx from 'clsx';
import { Button, Card, Form, Spinner, Tab, Tabs } from 'react-bootstrap';
import { useApolloClient } from '@apollo/client';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import YaleMojiLink from '../components/Navbar/YaleMojiLink';
import { PeopleYaleMoji } from '../components/PeopleYaleMoji';
import { Popout } from '../components/Search/Popout';
import { PopoutSelect } from '../components/Search/PopoutSelect';
import { LinkLikeText, TextComponent } from '../components/Typography';
import { UserYaleMoji } from '../components/UserYaleMoji';
import WishlistItems from '../components/Wishlist/WishlistItems';
import AddFriendDropdown from '../components/Worksheet/Dropdowns/AddFriendDropdown/AddFriendDropdown';
import { resetCatalogCache } from '../ferry/ferryCatalogCache';
import { useFerry, useWorksheetInfo } from '../hooks/useFerry';
import { useWishlist } from '../hooks/useWishlist';
import { useYaleMoji } from '../hooks/useYaleMoji';
import {
  getMyProfile,
  revokeEvaluationsAccess,
  updateMyProfile,
  type MyProfile,
  type ProfilePrivacy,
} from '../queries/api';
import type { NetId } from '../queries/graphql-types';
import type { Option } from '../search/searchTypes';
import { useStore, type Store } from '../store';
import { bumpCatalogCacheBustToken } from '../utilities/catalogCache';
import { createCourseModalLink, suspended } from '../utilities/display';
import { createCatalogLink } from '../utilities/navigation';
import styles from './Profile.module.css';

const MyNotes = suspended(() => import('../components/MyNotes/MyNotes'));

const PROFILE_TAB_KEYS = [
  'overview',
  'settings',
  'wishlist',
  'notes',
  'advanced',
] as const;
type ProfileTabKey = (typeof PROFILE_TAB_KEYS)[number];

function isProfileTabKey(key: string): key is ProfileTabKey {
  return PROFILE_TAB_KEYS.includes(key as ProfileTabKey);
}

function tabParamToActiveKey(tabParam: string | null): ProfileTabKey {
  if (tabParam === 'overview') return 'overview';
  if (tabParam === 'settings') return 'settings';
  if (tabParam === 'wishlist') return 'wishlist';
  if (tabParam === 'notes') return 'notes';
  if (tabParam === 'advanced') return 'advanced';
  return 'overview';
}

function activeKeyToTabParam(key: ProfileTabKey): string | null {
  if (key === 'overview') return null;
  if (key === 'settings') return 'settings';
  if (key === 'wishlist') return 'wishlist';
  if (key === 'notes') return 'notes';
  return 'advanced';
}

function nameFieldPlaceholders(
  profile: Pick<
    MyProfile,
    'displayFirstName' | 'displayLastName' | 'firstName' | 'lastName'
  >,
  user: { firstName?: string | null; lastName?: string | null },
) {
  return {
    first:
      profile.displayFirstName ?? profile.firstName ?? user.firstName ?? '',
    last: profile.displayLastName ?? profile.lastName ?? user.lastName ?? '',
  };
}

const selectProfileStore = (state: Store) => ({
  isMobile: state.isMobile,
  isTablet: state.isTablet,
  toggleTutorial: state.toggleTutorial,
  user: state.user,
  userRefresh: state.userRefresh,
  worksheets: state.worksheets,
  worksheetsRefresh: state.worksheetsRefresh,
  friends: state.friends,
  friendRequests: state.friendRequests,
  outgoingFriendRequests: state.outgoingFriendRequests,
  friendRefresh: state.friendRefresh,
  friendReqRefresh: state.friendReqRefresh,
  removeFriend: state.removeFriend,
  addFriend: state.addFriend,
  cancelFriendRequest: state.cancelFriendRequest,
  viewedSeason: state.viewedSeason,
});

const alphaSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: 'base',
  });

const visibilityLabels: {
  value: keyof ProfilePrivacy;
  label: string;
}[] = [
  { value: 'nameVisibility', label: 'Name' },
  { value: 'emailVisibility', label: 'Email' },
  { value: 'yearVisibility', label: 'Class Year' },
  { value: 'schoolVisibility', label: 'School' },
  { value: 'majorVisibility', label: 'Major' },
];

const visibilityOptions: {
  value: 'public' | 'friends' | 'self';
  label: string;
}[] = [
  { value: 'public', label: 'Public' },
  { value: 'friends', label: 'Friends' },
  { value: 'self', label: 'Only me' },
];

type ProfileSettings = {
  profilePageEnabled: boolean;
  allowAnonymousProfileView: boolean;
  privacy: ProfilePrivacy;
};

function Profile() {
  const navigate = useNavigate();
  const {
    isMobile,
    isTablet,
    toggleTutorial,
    user: currentUser,
    userRefresh,
    worksheets,
    worksheetsRefresh,
    friends,
    friendRequests,
    outgoingFriendRequests,
    friendRefresh,
    friendReqRefresh,
    removeFriend,
    addFriend,
    cancelFriendRequest,
    viewedSeason,
  } = useStore(useShallow(selectProfileStore));
  const { avatar } = useYaleMoji(currentUser?.netId);
  const { requestSeasons } = useFerry();
  const apolloClient = useApolloClient();

  const [catalogRefreshing, setCatalogRefreshing] = useState(false);
  const [preferredFirstNameInput, setPreferredFirstNameInput] = useState('');
  const [preferredLastNameInput, setPreferredLastNameInput] = useState('');
  const [placeholderFirstName, setPlaceholderFirstName] = useState('');
  const [placeholderLastName, setPlaceholderLastName] = useState('');
  const [privacyDraft, setPrivacyDraft] = useState<ProfilePrivacy | null>(null);
  const [profilePageEnabled, setProfilePageEnabled] = useState(true);
  const [allowAnonymousProfileView, setAllowAnonymousProfileView] =
    useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const lastConfirmed = useRef<ProfileSettings | null>(null);
  const [revokingEvals, setRevokingEvals] = useState(false);
  const [revokeArmed, setRevokeArmed] = useState(false);
  const [revokeConfirmed, setRevokeConfirmed] = useState(false);
  const [showSentRequests, setShowSentRequests] = useState(false);

  const [profileWorksheetNumber, setProfileWorksheetNumber] = useState(
    () => useStore.getState().viewedWorksheetNumber,
  );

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

  const { wishlistLoading, wishlistError, wishlistCourses } = useWishlist();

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

  useEffect(() => {
    if (!currentUser) return;
    void getMyProfile().then((data) => {
      if (!data) return;
      setPreferredFirstNameInput(data.preferredFirstName ?? '');
      setPreferredLastNameInput(data.preferredLastName ?? '');
      setPrivacyDraft(data.privacy);
      setProfilePageEnabled(data.profilePageEnabled);
      setAllowAnonymousProfileView(data.allowAnonymousProfileView);
      lastConfirmed.current = data;
      const { first, last } = nameFieldPlaceholders(data, currentUser);
      setPlaceholderFirstName(first);
      setPlaceholderLastName(last);
    });
  }, [currentUser]);

  useEffect(() => {
    if (wishlistError) Sentry.captureException(wishlistError);
  }, [wishlistError]);

  useEffect(() => {
    if (!worksheets) return;
    const seasonWs = worksheets.get(viewedSeason);
    if (!seasonWs) return;
    const globalWs = useStore.getState().viewedWorksheetNumber;
    setProfileWorksheetNumber((cur) => {
      if (seasonWs.has(cur)) return cur;
      if (seasonWs.has(globalWs)) return globalWs;
      const nums = [...seasonWs.keys()].sort((a, b) => a - b);
      return nums.includes(0) ? 0 : (nums[0] ?? 0);
    });
  }, [worksheets, viewedSeason]);

  const {
    loading: profileWorksheetCatalogLoading,
    error: profileWorksheetCatalogError,
    data: profileWorksheetCourses,
  } = useWorksheetInfo(worksheets, viewedSeason, profileWorksheetNumber);

  const worksheetOptions = useMemo(() => {
    if (!worksheets) return [];
    const seasonWorksheets = worksheets.get(viewedSeason);
    const entries = seasonWorksheets ? [...seasonWorksheets.entries()] : [];
    if (!entries.some(([number]) => number === 0)) {
      entries.push([
        0,
        {
          name: 'Main Worksheet',
          courses: [],
        },
      ]);
    }

    return entries
      .sort(([a], [b]) => a - b)
      .map(([number, worksheet]) => ({
        value: number,
        label: worksheet.name,
      }));
  }, [worksheets, viewedSeason]);

  const sortedWorksheetCourses = useMemo(
    () =>
      profileWorksheetCourses
        .filter((course) => !course.hidden)
        .sort((a, b) =>
          alphaSort(a.listing.course.title, b.listing.course.title),
        ),
    [profileWorksheetCourses],
  );

  const selectedWorksheetOption = useMemo(
    () =>
      worksheetOptions.find(
        (option) => option.value === profileWorksheetNumber,
      ) ??
      worksheetOptions[0] ??
      null,
    [worksheetOptions, profileWorksheetNumber],
  );

  const removeFriendWithConfirmation = useCallback(
    (friendNetId: NetId, isRequest: boolean) =>
      new Promise<void>((resolve) => {
        toast.warning(
          <div>
            You are about to {isRequest ? 'decline a request from' : 'remove'}{' '}
            {friendNetId}.
            <br />
            <b>This is irreversible without another friend request.</b>
            <br />
            Do you want to continue?
            <br />
            <LinkLikeText
              className="me-2"
              onClick={async () => {
                await removeFriend(friendNetId, isRequest);
                resolve();
                toast.dismiss(`remove-${friendNetId}`);
              }}
            >
              Yes
            </LinkLikeText>
            <LinkLikeText
              onClick={() => {
                toast.dismiss(`remove-${friendNetId}`);
                resolve();
              }}
            >
              No
            </LinkLikeText>
          </div>,
          { duration: Infinity, id: `remove-${friendNetId}` },
        );
      }),
    [removeFriend],
  );

  if (!currentUser) {
    return (
      <div className={clsx(styles.container, 'mx-auto')}>
        <h1 className={clsx(styles.profileHeader, 'mt-5 mb-3')}>Profile</h1>
        <TextComponent type="secondary">Loading...</TextComponent>
      </div>
    );
  }

  const fullName =
    currentUser.firstName && currentUser.lastName
      ? `${currentUser.firstName} ${currentUser.lastName}`
      : null;

  const friendsList = friends ? Object.entries(friends) : [];
  const friendRequestsList = friendRequests ?? [];
  const sentRequestsList = outgoingFriendRequests ?? [];
  const friendsLoading = !friends || !friendRequests;
  const worksheetsLoading = !worksheets || profileWorksheetCatalogLoading;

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

  const applySettings = (settings: ProfileSettings) => {
    setPrivacyDraft(settings.privacy);
    setProfilePageEnabled(settings.profilePageEnabled);
    setAllowAnonymousProfileView(settings.allowAnonymousProfileView);
    lastConfirmed.current = settings;
  };

  const saveSetting = async (patch: {
    profilePageEnabled?: boolean;
    allowAnonymousProfileView?: boolean;
    privacy?: Partial<ProfilePrivacy>;
  }) => {
    setSavingSettings(true);
    try {
      const updated = await updateMyProfile(patch);
      if (updated) {
        applySettings(updated);
        return;
      }
      const stored = (await getMyProfile()) ?? lastConfirmed.current;
      if (stored) applySettings(stored);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveProfileSettings = async () => {
    if (!privacyDraft) return;
    setSavingProfile(true);
    try {
      const updated = await updateMyProfile({
        preferredFirstName:
          preferredFirstNameInput.trim().length > 0
            ? preferredFirstNameInput.trim()
            : null,
        preferredLastName:
          preferredLastNameInput.trim().length > 0
            ? preferredLastNameInput.trim()
            : null,
      });
      if (!updated) return;
      setPreferredFirstNameInput(updated.preferredFirstName ?? '');
      setPreferredLastNameInput(updated.preferredLastName ?? '');
      const { first, last } = nameFieldPlaceholders(updated, currentUser);
      setPlaceholderFirstName(first);
      setPlaceholderLastName(last);
      await Promise.all([userRefresh(), friendRefresh(), friendReqRefresh()]);
      toast.success('Preferred name updated.');
    } finally {
      setSavingProfile(false);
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
    <div className={clsx(styles.container, 'mx-auto')}>
      <div className={styles.headerContainer}>
        <UserYaleMoji
          netId={currentUser.netId}
          name={[currentUser.firstName, currentUser.lastName]
            .filter(Boolean)
            .join(' ')}
          className={styles.profileAvatar}
        />
        <h1 className={styles.profileHeader}>Profile</h1>
        <div className={styles.profileActions}>
          {!currentUser.hasEvals && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/challenge')}
            >
              Go to challenge
            </Button>
          )}
          <YaleMojiLink
            href={
              avatar
                ? 'https://yalemoji.com/editor?ref=coursetable'
                : 'https://yalemoji.com/create?ref=coursetable'
            }
            className="btn btn-primary btn-sm"
            target="_blank"
          >
            {avatar ? 'Edit your Yalemoji' : 'Make your Yalemoji'}
          </YaleMojiLink>
        </div>
      </div>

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
              <Card className={styles.profileCard}>
                <Card.Body className={styles.cardBody}>
                  <h3 className={styles.sectionTitle}>Basic Info</h3>
                  <div className={styles.infoRow}>
                    <TextComponent type="secondary" className={styles.label}>
                      Name
                    </TextComponent>
                    <TextComponent className={styles.value}>
                      {fullName || 'Not available'}
                    </TextComponent>
                  </div>
                  <div className={styles.infoRow}>
                    <TextComponent type="secondary" className={styles.label}>
                      Net ID
                    </TextComponent>
                    <TextComponent className={styles.value}>
                      {currentUser.netId}
                    </TextComponent>
                  </div>
                  <div className={styles.infoRow}>
                    <TextComponent type="secondary" className={styles.label}>
                      Email
                    </TextComponent>
                    <TextComponent className={styles.value}>
                      {currentUser.email || 'Not available'}
                    </TextComponent>
                  </div>
                  <div className={styles.infoRow}>
                    <TextComponent type="secondary" className={styles.label}>
                      Class Year
                    </TextComponent>
                    <TextComponent className={styles.value}>
                      {currentUser.year
                        ? String(currentUser.year)
                        : 'Not available'}
                    </TextComponent>
                  </div>
                  {currentUser.school && (
                    <div className={styles.infoRow}>
                      <TextComponent type="secondary" className={styles.label}>
                        School
                      </TextComponent>
                      <TextComponent className={styles.value}>
                        {currentUser.school}
                      </TextComponent>
                    </div>
                  )}
                  <div className={styles.infoRow}>
                    <TextComponent type="secondary" className={styles.label}>
                      Major
                    </TextComponent>
                    <TextComponent className={styles.value}>
                      {currentUser.major || 'Undeclared'}
                    </TextComponent>
                  </div>
                </Card.Body>
              </Card>

              <Card className={styles.profileCard}>
                <Card.Body className={clsx(styles.cardBody, styles.scrollCard)}>
                  <h3 className={styles.sectionTitle}>Friends</h3>
                  <div className={styles.friendForm}>
                    <AddFriendDropdown
                      mobile={false}
                      removeFriend={removeFriendWithConfirmation}
                      fullWidth
                    />
                  </div>

                  {friendsLoading && (
                    <TextComponent type="secondary">
                      Loading friends...
                    </TextComponent>
                  )}

                  {!friendsLoading && friendRequestsList.length > 0 && (
                    <div className={styles.friendRequests}>
                      <TextComponent
                        type="secondary"
                        className={styles.requestsLabel}
                      >
                        Incoming requests
                      </TextComponent>
                      {friendRequestsList.map((request) => (
                        <div
                          key={request.netId}
                          className={styles.friendRequestItem}
                        >
                          <Link
                            to={`/u/${request.netId}`}
                            className={clsx(
                              styles.friendProfileLink,
                              styles.friendRowLink,
                            )}
                          >
                            <PeopleYaleMoji
                              netId={request.netId}
                              name={request.name}
                            />
                            <span className={styles.friendIdentityText}>
                              <TextComponent className={styles.friendName}>
                                {request.name || request.netId}
                              </TextComponent>
                              <TextComponent
                                type="secondary"
                                className={styles.friendNetId}
                              >
                                {request.netId}
                              </TextComponent>
                            </span>
                          </Link>
                          <div className={styles.friendActions}>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                void addFriend(request.netId);
                              }}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                void removeFriendWithConfirmation(
                                  request.netId,
                                  true,
                                );
                              }}
                            >
                              Decline
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!friendsLoading && sentRequestsList.length > 0 && (
                    <div className={styles.friendRequests}>
                      <LinkLikeText
                        className="align-self-start"
                        aria-expanded={showSentRequests}
                        onClick={() => setShowSentRequests((show) => !show)}
                      >
                        {showSentRequests ? 'Hide' : 'Show'} sent requests (
                        {sentRequestsList.length})
                      </LinkLikeText>
                      {showSentRequests &&
                        sentRequestsList.map((request) => (
                          <div
                            key={request.netId}
                            className={styles.friendRequestItem}
                          >
                            <Link
                              to={`/u/${request.netId}`}
                              className={clsx(
                                styles.friendProfileLink,
                                styles.friendRowLink,
                              )}
                            >
                              <PeopleYaleMoji
                                netId={request.netId}
                                name={request.name}
                              />
                              <span className={styles.friendIdentityText}>
                                <TextComponent className={styles.friendName}>
                                  {request.name || request.netId}
                                </TextComponent>
                                <TextComponent
                                  type="secondary"
                                  className={styles.friendNetId}
                                >
                                  {request.netId}
                                </TextComponent>
                              </span>
                            </Link>
                            <div className={styles.friendActions}>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  void cancelFriendRequest(request.netId);
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}

                  {!friendsLoading && friendsList.length === 0 ? (
                    <TextComponent type="secondary" className="mt-1">
                      No friends yet
                    </TextComponent>
                  ) : !friendsLoading ? (
                    <div className={styles.friendsList}>
                      {friendsList.map(([friendNetId, friendData]) => (
                        <div key={friendNetId} className={styles.friendItem}>
                          <Link
                            to={`/u/${friendNetId}`}
                            className={clsx(
                              styles.friendProfileLink,
                              styles.friendRowLink,
                            )}
                          >
                            <PeopleYaleMoji
                              netId={friendNetId}
                              name={friendData.name}
                            />
                            <span className={styles.friendIdentityText}>
                              <TextComponent className={styles.friendName}>
                                {friendData.name || friendNetId}
                              </TextComponent>
                              <TextComponent
                                type="secondary"
                                className={styles.friendNetId}
                              >
                                {friendNetId}
                              </TextComponent>
                            </span>
                          </Link>
                          <div className={styles.friendActions}>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                void removeFriendWithConfirmation(
                                  friendNetId as NetId,
                                  false,
                                );
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </Card.Body>
              </Card>

              <Card className={styles.profileCard}>
                <Card.Body className={clsx(styles.cardBody, styles.scrollCard)}>
                  <h3 className={styles.sectionTitle}>Worksheets</h3>
                  {!worksheetsLoading && selectedWorksheetOption && (
                    <div className={styles.friendForm}>
                      <Popout
                        key={selectedWorksheetOption.value}
                        buttonText={selectedWorksheetOption.label}
                        clearIcon={false}
                        fullWidth
                      >
                        <PopoutSelect<Option<number>, false>
                          value={selectedWorksheetOption}
                          options={worksheetOptions}
                          showControl={false}
                          minWidth={0}
                          onChange={(option) => {
                            if (option) setProfileWorksheetNumber(option.value);
                          }}
                        />
                      </Popout>
                    </div>
                  )}
                  {worksheetsLoading ? (
                    <TextComponent type="secondary">
                      Loading worksheets...
                    </TextComponent>
                  ) : profileWorksheetCatalogError ? (
                    <TextComponent type="secondary">
                      Failed to load worksheet.
                    </TextComponent>
                  ) : sortedWorksheetCourses.length === 0 ? (
                    <TextComponent type="secondary">
                      No courses yet
                    </TextComponent>
                  ) : (
                    <ul className="ps-3 my-2">
                      {sortedWorksheetCourses.map(({ listing, crn }) => (
                        <li key={crn}>
                          <Link
                            to={createCourseModalLink(listing, searchParams)}
                            className={styles.friendLink}
                          >
                            <TextComponent>
                              {listing.course.title}
                            </TextComponent>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card.Body>
              </Card>
            </div>
          </div>
        </Tab>
        <Tab eventKey="settings" title="Settings">
          <div className={styles.tabContent}>
            <Card className={clsx(styles.profileCard, 'mb-3')}>
              <Card.Body
                className={clsx(styles.cardBody, styles.settingsCardBody)}
              >
                {!privacyDraft ? (
                  <TextComponent type="secondary">
                    Loading profile settings...
                  </TextComponent>
                ) : (
                  <>
                    <section className={styles.settingsSection}>
                      <TextComponent className={styles.settingsSectionTitle}>
                        Preferences
                      </TextComponent>
                      <div
                        className={clsx(
                          styles.settingsSectionFields,
                          styles.settingsSectionFieldsTwoCol,
                        )}
                      >
                        <Form.Group
                          controlId="preferredFirstName"
                          className={styles.compactField}
                        >
                          <Form.Label>Preferred first name</Form.Label>
                          <Form.Control
                            value={preferredFirstNameInput}
                            maxLength={20}
                            onChange={(event) =>
                              setPreferredFirstNameInput(event.target.value)
                            }
                            placeholder={placeholderFirstName}
                          />
                        </Form.Group>
                        <Form.Group
                          controlId="preferredLastName"
                          className={styles.compactField}
                        >
                          <Form.Label>Preferred last name</Form.Label>
                          <Form.Control
                            value={preferredLastNameInput}
                            maxLength={20}
                            onChange={(event) =>
                              setPreferredLastNameInput(event.target.value)
                            }
                            placeholder={placeholderLastName}
                          />
                        </Form.Group>
                      </div>
                    </section>
                    <div className={styles.settingsActions}>
                      <Button
                        variant="primary"
                        onClick={handleSaveProfileSettings}
                        disabled={savingProfile}
                      >
                        {savingProfile ? 'Saving...' : 'Save preferred name'}
                      </Button>
                    </div>
                    <section className={styles.settingsSection}>
                      <TextComponent className={styles.settingsSectionTitle}>
                        Profile page
                      </TextComponent>
                      <TextComponent
                        type="secondary"
                        className={styles.visibilityDisclaimer}
                      >
                        {profilePageEnabled ? (
                          <>
                            Your shareable URL is{' '}
                            <Link to={`/u/${currentUser.netId}`}>
                              /u/{currentUser.netId}
                            </Link>
                            {allowAnonymousProfileView
                              ? '. Anyone can view it.'
                              : '. Only signed-in CourseTable users can view it.'}
                          </>
                        ) : (
                          'Your profile page is private.'
                        )}
                      </TextComponent>
                      <Form.Check
                        type="switch"
                        id="profile-page-enabled"
                        className="mb-2"
                        label="Show my profile page"
                        checked={profilePageEnabled}
                        disabled={savingSettings}
                        onChange={(event) => {
                          const on = event.target.checked;
                          setProfilePageEnabled(on);
                          if (!on) setAllowAnonymousProfileView(false);
                          void saveSetting({ profilePageEnabled: on });
                        }}
                      />
                      <Form.Check
                        type="switch"
                        id="profile-anonymous-view"
                        className="mb-2"
                        label="Allow logged-out visitors to view my profile page"
                        checked={allowAnonymousProfileView}
                        disabled={!profilePageEnabled || savingSettings}
                        onChange={(event) => {
                          const on = event.target.checked;
                          setAllowAnonymousProfileView(on);
                          void saveSetting({ allowAnonymousProfileView: on });
                        }}
                      />
                    </section>
                    <section className={styles.settingsSection}>
                      <TextComponent className={styles.settingsSectionTitle}>
                        Visibility
                      </TextComponent>
                      {privacyDraft.nameVisibility !== 'public' && (
                        <TextComponent
                          type="secondary"
                          className={styles.visibilityDisclaimer}
                        >
                          Because your name is not public, students who are not
                          your friends will only see your NetID when you send
                          them a friend request. The same applies in the other
                          direction: if someone requests you, you may only see
                          their NetID until you are friends, depending on their
                          privacy settings.
                        </TextComponent>
                      )}
                      <div
                        className={clsx(
                          styles.settingsSectionFields,
                          styles.privacyGrid,
                        )}
                      >
                        {visibilityLabels.map(({ value, label }) => (
                          <div key={value} className={styles.privacyRow}>
                            <TextComponent className={styles.privacyLabel}>
                              {label}
                            </TextComponent>
                            <div className={styles.visibilityOptions}>
                              {visibilityOptions.map((option) => {
                                const optionId = `${value}-${option.value}`;
                                return (
                                  <Form.Check
                                    key={option.value}
                                    inline
                                    type="radio"
                                    id={optionId}
                                    name={`visibility-${value}`}
                                    label={option.label}
                                    checked={
                                      privacyDraft[value] === option.value
                                    }
                                    disabled={savingSettings}
                                    onChange={() => {
                                      setPrivacyDraft({
                                        ...privacyDraft,
                                        [value]: option.value,
                                      });
                                      void saveSetting({
                                        privacy: { [value]: option.value },
                                      });
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}
              </Card.Body>
            </Card>
          </div>
        </Tab>
        <Tab eventKey="wishlist" title="Wishlist">
          <div className={styles.tabContent}>
            <Card className={styles.profileCard}>
              <Card.Body className={styles.cardBody}>
                <h3 className={styles.sectionTitle}>Wishlist</h3>
                <TextComponent
                  type="secondary"
                  className={styles.wishlistIntro}
                >
                  Courses you bookmark appear here. Use the bookmark icon on a
                  course to add or remove them.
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
        </Tab>
        <Tab eventKey="notes" title="My Notes">
          <div className={styles.tabContent}>
            <Card className={styles.profileCard}>
              <Card.Body className={styles.cardBody}>
                <h3 className={styles.sectionTitle}>My Notes</h3>
                {activeTabKey === 'notes' && <MyNotes />}
              </Card.Body>
            </Card>
          </div>
        </Tab>
        <Tab eventKey="advanced" title="Advanced">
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
        </Tab>
      </Tabs>
    </div>
  );
}

export default Profile;
