import React, {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import { useAlert } from '../../../contexts/AlertContext';
import { TravelFeedItem } from '../components/TravelFeedList';
import { acceptInvitation, rejectInvitation } from '../../../api/trips';
import { useQueryClient } from '@tanstack/react-query';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import {
  usePendingInvitationActions,
  usePendingInvitations,
} from '../../../hooks/usePendingInvitations';
import {
  useFeedPosts,
  useFeedRegionCounts,
  useFeedResultCount,
} from '../hooks/queries';
import { formatDuration } from '../services/communityApi';
import { resolveAvatarUrl } from '../utils/avatar';
import { buildFeedRegionOptions } from '../utils/feedRegions';
import { FeedFilterParams } from '../types';
import {
  acceptedInviteTarget,
  describeAcceptResult,
  describeRejectResult,
} from '../../../utils/collaborationRequest';
import { shouldOpenCreateButton } from '../../itinerary/utils/createButtonCollapse';
import {
  ALL,
  DURATION_RANGES,
  FEED_FALLBACK_IMAGE,
  FEED_REGIONS,
  SORT_PARAMS,
  DEFAULT_SORT_BY,
} from '../constants/travelFeed';
import TravelFeedScreenView from './TravelFeedScreen.view';

// 돌아와서 목록을 새로 받을 때 뼈대 카드를 최소로 보여 주는 시간.
const SKELETON_MIN_MS = 700;

// 화면을 떠나는 전환이 끝나기를 기다리는 시간. 이 뒤에 목록을 뼈대로 바꿔 둔다.
const LEAVE_TRANSITION_MS = 500;

export default function TravelFeedScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  const requireLogin = useRequireLogin();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState(DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterRegion, setFilterRegion] = useState(ALL);
  const [filterDuration, setFilterDuration] = useState(ALL);

  const [isFilterModalVisible, setFilterModalVisible] = useState(false);
  const [isNotificationModalVisible, setNotificationModalVisible] =
    useState(false);
  const { data: pendingRequests = [] } = usePendingInvitations(!!user);
  const pendingInvitations = usePendingInvitationActions();

  const [tempSortBy, setTempSortBy] = useState(DEFAULT_SORT_BY);
  const [tempSortOrder, setTempSortOrder] = useState<'asc' | 'desc'>('desc');
  const [tempDuration, setTempDuration] = useState(ALL);
  const [tempTag, setTempTag] = useState<string | null>(null);
  const [tempRegion, setTempRegion] = useState(ALL);

  const regionCountsQuery = useFeedRegionCounts();
  const regionOptions = useMemo(
    () => buildFeedRegionOptions(regionCountsQuery.data),
    [regionCountsQuery.data],
  );
  const regions = useMemo(() => {
    // 서버가 표준 목록에 없는 이름을 세어 주면 그것도 고를 수 있게 뒤에 붙인다.
    const extras = regionOptions
      .map(option => option.region)
      .filter(region => !FEED_REGIONS.includes(region));
    return [ALL, ...FEED_REGIONS, ...extras];
  }, [regionOptions]);

  // 정렬도 상세 필터 안에서 고른다. 기본(최신순·내림차순)에서 바꿨을 때만 조건으로 센다.
  // 정렬만 바꾼 것은 걸러낸 것이 아니라서 '조건에 맞는 결과 없음' 판단에는 넣지 않는다.
  const isSortChanged = sortBy !== DEFAULT_SORT_BY || sortOrder !== 'desc';
  const isFilterApplied =
    filterDuration !== ALL || filterRegion !== ALL || !!selectedTag;
  const activeFilterCount =
    (filterDuration !== ALL ? 1 : 0) +
    (filterRegion !== ALL ? 1 : 0) +
    (selectedTag ? 1 : 0) +
    (isSortChanged ? 1 : 0);

  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 목록을 내리는 동안에는 글쓰기 단추를 동그랗게 접어 카드를 덜 가린다.
  const [isCreateOpen, setCreateOpen] = useState(true);
  const lastFeedOffset = useRef(0);

  const handleFeedScroll = useCallback((offsetY: number) => {
    const previous = lastFeedOffset.current;
    lastFeedOffset.current = offsetY;
    setCreateOpen(open => shouldOpenCreateButton(previous, offsetY, open));
  }, []);

  const feedFilters: FeedFilterParams = useMemo(() => {
    const duration = DURATION_RANGES[filterDuration];
    return {
      region: filterRegion === ALL ? undefined : filterRegion,
      minDays: duration?.minDays,
      maxDays: duration?.maxDays,
      tag: selectedTag ?? undefined,
      sort: SORT_PARAMS[sortBy] ?? 'latest',
      order: sortOrder,
      q: debouncedQuery || undefined,
    };
  }, [
    filterRegion,
    filterDuration,
    selectedTag,
    sortBy,
    sortOrder,
    debouncedQuery,
  ]);

  const feedQuery = useFeedPosts(feedFilters);

  // 화면으로 돌아올 때마다 목록을 비우고 처음부터 새로 받는다. 비우는 동안 불러오는 중
  // 화면(뼈대 카드)이 보인다. 처음 열 때는 위 쿼리가 이미 받으므로 건너뛴다.
  const feedQueryKey = useRef<readonly unknown[]>([]);
  feedQueryKey.current = ['community', 'posts', 'feed', feedFilters, 12];
  const refetchRegions = useRef(regionCountsQuery.refetch);
  refetchRegions.current = regionCountsQuery.refetch;
  const hasFocusedOnce = useRef(false);
  // 응답이 빨라도 뼈대 카드가 눈에 띄도록 돌아올 때는 최소 이 시간만큼 보여 준다.
  const [holdSkeleton, setHoldSkeleton] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        // 떠날 때 이미 뼈대로 바꿔 두었으므로, 돌아오는 화면 전환 중에 이전 목록이 보였다가
        // 뼈대로 바뀌는 일이 없다. 여기서는 새로 받고 최소 시간만 채운다.
        clearTimeout(holdTimer.current);
        holdTimer.current = setTimeout(
          () => setHoldSkeleton(false),
          SKELETON_MIN_MS,
        );
        void queryClient.resetQueries({
          queryKey: feedQueryKey.current,
          exact: true,
        });
        void refetchRegions.current();
      }
      hasFocusedOnce.current = true;
      // 화면을 떠난 뒤(상세로 들어가거나 다른 탭으로 간 뒤) 목록을 뼈대로 바꿔 둔다.
      // 떠나는 화면 전환이 끝나 목록이 가려진 다음에 바꿔야 전환 중에 번쩍이지 않는다.
      return () => {
        clearTimeout(holdTimer.current);
        holdTimer.current = setTimeout(
          () => setHoldSkeleton(true),
          LEAVE_TRANSITION_MS,
        );
      };
    }, [queryClient]),
  );

  // 필터 창에서 지금 고른 조건으로 걸러지는 수. 단추 문구 "여행기 N개 보기"에 쓴다.
  const tempFeedFilters: FeedFilterParams = useMemo(() => {
    const duration = DURATION_RANGES[tempDuration];
    return {
      region: tempRegion === ALL ? undefined : tempRegion,
      minDays: duration?.minDays,
      maxDays: duration?.maxDays,
      tag: tempTag ?? undefined,
      sort: SORT_PARAMS[tempSortBy] ?? 'latest',
      order: tempSortOrder,
      q: debouncedQuery || undefined,
    };
  }, [
    tempRegion,
    tempDuration,
    tempTag,
    tempSortBy,
    tempSortOrder,
    debouncedQuery,
  ]);
  const resultCountQuery = useFeedResultCount(
    tempFeedFilters,
    isFilterModalVisible,
  );

  const feedItems: TravelFeedItem[] = useMemo(
    () =>
      (feedQuery.data?.pages ?? [])
        .flatMap(page => page.items)
        .map(post => ({
          id: String(post.id),
          title: post.title,
          description: post.description ?? '',
          author: post.author,
          authorAvatar:
            resolveAvatarUrl(post.authorImage, post.authorAvatarHash, 100) ??
            '',
          thumbnailUrl: post.image || FEED_FALLBACK_IMAGE,
          createdAt: post.createdAt,
          likes: post.likes,
          dislikes: post.dislikes,
          comments: post.comments,
          views: post.views,
          forks: post.forks ?? 0,
          location: post.region ?? post.location ?? '',
          duration: formatDuration(post.durationDays),
          routePlaces: post.placesByDay?.[0]?.places ?? [],
          placeCount: post.placeCount ?? 0,
        })),
    [feedQuery.data],
  );

  // 위쪽 당김 표시는 사용자가 직접 당겼을 때만 돈다. 화면으로 돌아와 새로 받거나
  // 뒤에서 다시 받을 때는 목록 위에 표시가 번쩍이지 않게 따로 센다.
  const [isPulling, setPulling] = useState(false);
  const handlePullRefresh = useCallback(async () => {
    setPulling(true);
    try {
      await feedQuery.refetch();
    } finally {
      setPulling(false);
    }
  }, [feedQuery]);

  const handleLoadMore = useCallback(() => {
    if (feedQuery.hasNextPage && !feedQuery.isFetchingNextPage) {
      void feedQuery.fetchNextPage();
    }
  }, [feedQuery]);

  const findRequestType = (requestId: number) =>
    pendingRequests.find(r => r.requestId === requestId)?.type;

  const handleAccept = async (requestId: number) => {
    const request = pendingRequests.find(r => r.requestId === requestId);
    const type = request?.type;
    const invitedPlanId = acceptedInviteTarget(request);
    try {
      await acceptInvitation(requestId);

      void invalidatePlanCaches(queryClient);
      await pendingInvitations.remove(requestId);
      // 초대를 받아들였으면 그 일정이 목적지다. 알림 창을 닫고 바로 넘긴다.
      if (invitedPlanId) {
        setNotificationModalVisible(false);
        navigation.navigate('ItineraryEditor', { planId: invitedPlanId });
        return;
      }
      showAlert({
        title: '요청을 수락했어요',
        message: describeAcceptResult(type),
      });
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await pendingInvitations.removeIfProcessed(requestId, e)) {
        showAlert({
          title: '이미 처리된 요청이에요',
          message: '알림 목록에서 정리했어요.',
        });
        return;
      }
      showAlert({
        title: '요청을 수락하지 못했어요',
        message: '인터넷 연결을 확인하고 다시 시도해 주세요.',
      });
    }
  };

  const handleReject = async (requestId: number) => {
    const type = findRequestType(requestId);
    try {
      await rejectInvitation(requestId);
      showAlert({ title: '거절했어요', message: describeRejectResult(type) });
      await pendingInvitations.remove(requestId);
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await pendingInvitations.removeIfProcessed(requestId, e)) {
        showAlert({
          title: '이미 처리된 요청이에요',
          message: '알림 목록에서 정리했어요.',
        });
        return;
      }
      showAlert({
        title: '요청을 거절하지 못했어요',
        message: '인터넷 연결을 확인하고 다시 시도해 주세요.',
      });
    }
  };

  const onNotificationPress = () => {
    if (pendingRequests.length === 0) {
      showAlert({ title: '새로운 알림이 없어요' });
      return;
    }
    setNotificationModalVisible(true);
  };

  const onNavigateProfile = () => {
    navigation.navigate('Profile');
  };

  const handleFeedItemPress = (item: TravelFeedItem) => {
    navigation.navigate('FeedDetail', { postId: item.id });
  };

  const handleCreateFeed = () =>
    requireLogin('writeFeed', () => navigation.navigate('FeedCreate'));

  const openFilterModal = () => {
    setTempDuration(filterDuration);
    setTempTag(selectedTag);
    setTempRegion(filterRegion);
    setTempSortBy(sortBy);
    setTempSortOrder(sortOrder);
    setFilterModalVisible(true);
  };

  const applyFilters = () => {
    setFilterDuration(tempDuration);
    setSelectedTag(tempTag);
    setFilterRegion(tempRegion);
    setSortBy(tempSortBy);
    setSortOrder(tempSortOrder);
    setFilterModalVisible(false);
  };

  const resetFilters = () => {
    setTempDuration(ALL);
    setTempTag(null);
    setTempRegion(ALL);
    setTempSortBy(DEFAULT_SORT_BY);
    setTempSortOrder('desc');
  };

  // 결과 없음 화면의 '조건 지우기'. 검색어와 필터, 정렬을 모두 처음으로 돌린다.
  const clearAllConditions = () => {
    setSearchQuery('');
    setFilterRegion(ALL);
    setFilterDuration(ALL);
    setSelectedTag(null);
    setSortBy(DEFAULT_SORT_BY);
    setSortOrder('desc');
  };

  return (
    <TravelFeedScreenView
      nickname={user?.nickname}
      email={user?.email}
      pendingRequests={pendingRequests}
      onNotificationPress={onNotificationPress}
      onNavigateProfile={onNavigateProfile}
      searchQuery={searchQuery}
      onChangeSearchQuery={setSearchQuery}
      activeFilterCount={activeFilterCount}
      onOpenFilter={openFilterModal}
      resultCount={resultCountQuery.data}
      onClearFilters={clearAllConditions}
      feedItems={holdSkeleton ? [] : feedItems}
      onItemPress={handleFeedItemPress}
      isLoading={feedQuery.isLoading || holdSkeleton}
      isError={feedQuery.isError}
      isLoadingMore={feedQuery.isFetchingNextPage}
      isRefreshing={isPulling}
      isFiltered={isFilterApplied}
      isSearched={!!debouncedQuery}
      onRefresh={handlePullRefresh}
      onLoadMore={handleLoadMore}
      onScrollOffset={handleFeedScroll}
      isCreateOpen={isCreateOpen}
      onCreatePress={handleCreateFeed}
      isFilterVisible={isFilterModalVisible}
      onCloseFilter={() => setFilterModalVisible(false)}
      regions={regions}
      tempRegion={tempRegion}
      onSelectRegion={setTempRegion}
      tempDuration={tempDuration}
      onSelectDuration={setTempDuration}
      tempTag={tempTag}
      onSelectTag={setTempTag}
      onResetFilters={resetFilters}
      onApplyFilters={applyFilters}
      tempSortBy={tempSortBy}
      onSelectSortBy={setTempSortBy}
      tempSortOrder={tempSortOrder}
      onSelectSortOrder={setTempSortOrder}
      isNotificationVisible={isNotificationModalVisible}
      onCloseNotification={() => setNotificationModalVisible(false)}
      onAccept={handleAccept}
      onReject={handleReject}
    />
  );
}
