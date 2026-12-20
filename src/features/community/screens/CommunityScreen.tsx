import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAlert } from '../../../contexts/AlertContext';
import { getBackendErrorMessage } from '../../../utils/errorHandler';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { acceptInvitation, rejectInvitation } from '../../../api/trips';
import {
  acceptedInviteTarget,
  collaborationRequestNoun,
} from '../../../utils/collaborationRequest';
import { useQueryClient } from '@tanstack/react-query';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import {
  usePendingInvitationActions,
  usePendingInvitations,
} from '../../../hooks/usePendingInvitations';
import { AnswerFilterKey, BOARDS, BoardKey, SortKey } from '../constants/board';
import { CommunityStackParamList } from '../../../navigation/types';
import { postsQueryKey, useHotPosts, usePosts } from '../hooks/queries';
import CommunityScreenView from './CommunityScreen.view';

const SEARCH_DEBOUNCE_MS = 350;
// 돌아와서 목록을 새로 받을 때 뼈대를 최소로 보여 주는 시간과, 화면을 떠난 뒤 목록을
// 뼈대로 바꿔 두기까지 기다리는 시간(떠나는 화면 전환이 끝나기를 기다린다).
const SKELETON_MIN_MS = 700;
const LEAVE_TRANSITION_MS = 500;
// 답변 상태로 거른 목록이 이보다 짧으면 다음 쪽을 이어 받는다.
const FILTERED_MIN_ITEMS = 8;

export default function CommunityScreen() {
  const { showAlert } = useAlert();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<RouteProp<CommunityStackParamList, 'CommunityMain'>>();
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  const requireLogin = useRequireLogin();

  const [category, setCategory] = useState<BoardKey>(
    route.params?.category ?? 'free',
  );
  const [sort, setSort] = useState<SortKey>('latest');
  const [answerFilter, setAnswerFilter] = useState<AnswerFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isNotificationModalVisible, setNotificationModalVisible] =
    useState(false);
  const { data: pendingRequests = [] } = usePendingInvitations(!!user);
  const pendingInvitations = usePendingInvitationActions();

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedQuery(searchQuery.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const postsQuery = usePosts(category, sort, debouncedQuery);
  // 지금 뜨는 글은 검색·정렬과 무관하게 게시판마다 고정이다 (웹 CommunityPage와 동일)
  const hotPostsQuery = useHotPosts(category);

  // 게시판을 바꾸면 정렬·검색어를 초기 상태로 되돌린다 (웹 CommunityPage와 동일)
  const handleSelectCategory = useCallback((next: BoardKey) => {
    setCategory(next);
    setSort('latest');
    setAnswerFilter('all');
    setSearchQuery('');
    setDebouncedQuery('');
  }, []);

  const [holdSkeleton, setHoldSkeleton] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  // 화면으로 돌아올 때마다 목록을 비우고 처음부터 새로 받는다. 비우는 동안 뼈대가 보인다.
  // 처음 열 때는 위 쿼리가 이미 받으므로 건너뛴다.
  const postsKeyRef = useRef<readonly unknown[]>([]);
  postsKeyRef.current = postsQueryKey(category, sort, debouncedQuery);
  const refetchHot = useRef(hotPostsQuery.refetch);
  refetchHot.current = hotPostsQuery.refetch;
  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        clearTimeout(holdTimer.current);
        holdTimer.current = setTimeout(
          () => setHoldSkeleton(false),
          SKELETON_MIN_MS,
        );
        void queryClient.resetQueries({
          queryKey: postsKeyRef.current,
          exact: true,
        });
        void refetchHot.current();
      }
      hasFocusedOnce.current = true;
      // 화면을 떠난 뒤 목록을 뼈대로 바꿔 둔다. 전환이 끝나 가려진 다음에 바꿔야 번쩍이지 않는다.
      return () => {
        clearTimeout(holdTimer.current);
        holdTimer.current = setTimeout(
          () => setHoldSkeleton(true),
          LEAVE_TRANSITION_MS,
        );
      };
    }, [queryClient]),
  );

  // 서버에 답변 상태 조건이 없어, 받아 온 글에서 거른다.
  const posts = useMemo(() => {
    if (holdSkeleton) return [];
    const all = postsQuery.data?.pages.flatMap(page => page.items) ?? [];
    if (answerFilter === 'all') return all;
    return all.filter(post =>
      answerFilter === 'done' ? !!post.isAnswered : !post.isAnswered,
    );
  }, [postsQuery.data, holdSkeleton, answerFilter]);

  // 거르고 나면 한 화면을 못 채울 수 있어, 조건이 있으면 다음 쪽을 이어 받아 채운다.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = postsQuery;
  useEffect(() => {
    if (
      answerFilter !== 'all' &&
      posts.length < FILTERED_MIN_ITEMS &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [
    answerFilter,
    posts.length,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  ]);

  const handleApplyFilters = useCallback(
    (nextSort: SortKey, nextAnswer: AnswerFilterKey) => {
      setSort(nextSort);
      setAnswerFilter(nextAnswer);
    },
    [],
  );

  const fetchPendingRequests = pendingInvitations.invalidate;

  const findRequestNoun = useCallback(
    (requestId: number) =>
      collaborationRequestNoun(
        pendingRequests.find(r => r.requestId === requestId)?.type,
      ),
    [pendingRequests],
  );

  const handleAcceptInvitation = useCallback(
    async (requestId: number) => {
      const noun = findRequestNoun(requestId);
      const invitedPlanId = acceptedInviteTarget(
        pendingRequests.find(r => r.requestId === requestId),
      );
      try {
        await acceptInvitation(requestId);

        void invalidatePlanCaches(queryClient);
        await fetchPendingRequests();
        // 초대를 받아들였으면 그 일정이 목적지다. 알림 창을 닫고 바로 넘긴다.
        if (invitedPlanId) {
          setNotificationModalVisible(false);
          navigation.navigate('ItineraryEditor', { planId: invitedPlanId });
        }
      } catch (error) {
        showAlert({
          title: `${noun} 수락 실패`,
          message: getBackendErrorMessage(error),
          type: 'error',
        });
      }
    },
    [
      fetchPendingRequests,
      findRequestNoun,
      navigation,
      pendingRequests,
      queryClient,
      showAlert,
    ],
  );

  const handleRejectInvitation = useCallback(
    async (requestId: number) => {
      const noun = findRequestNoun(requestId);
      try {
        await rejectInvitation(requestId);
        await fetchPendingRequests();
      } catch (error) {
        showAlert({
          title: `${noun} 거절 실패`,
          message: getBackendErrorMessage(error),
          type: 'error',
        });
      }
    },
    [fetchPendingRequests, findRequestNoun, showAlert],
  );

  const handleWritePost = useCallback(
    () =>
      requireLogin('writePost', () =>
        navigation.navigate('CommunityCreate', { category }),
      ),
    [requireLogin, navigation, category],
  );

  const handlePostPress = useCallback(
    (postId: string) => {
      navigation.navigate('CommunityDetail', { postId });
    },
    [navigation],
  );

  const handleLoadMore = useCallback(() => {
    if (postsQuery.hasNextPage && !postsQuery.isFetchingNextPage) {
      void postsQuery.fetchNextPage();
    }
  }, [postsQuery]);

  // 위쪽 당김 표시는 사용자가 직접 당겼을 때만 돈다. 돌아와서 새로 받는 동안에는 뼈대가 대신한다.
  const [isPulling, setPulling] = useState(false);
  const handleRefresh = useCallback(async () => {
    setPulling(true);
    try {
      await postsQuery.refetch();
    } finally {
      setPulling(false);
    }
  }, [postsQuery]);

  return (
    <CommunityScreenView
      posts={posts}
      hotPosts={hotPostsQuery.data ?? []}
      boards={BOARDS}
      selectedCategory={category}
      onSelectCategory={handleSelectCategory}
      selectedSort={sort}
      answerFilter={answerFilter}
      onApplyFilters={handleApplyFilters}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onWritePost={handleWritePost}
      onPostPress={handlePostPress}
      isLoading={postsQuery.isLoading || holdSkeleton}
      isRefreshing={isPulling}
      isFetchingNextPage={postsQuery.isFetchingNextPage}
      isError={postsQuery.isError}
      onRefresh={handleRefresh}
      onLoadMore={handleLoadMore}
      user={user}
      pendingRequests={pendingRequests}
      isNotificationModalVisible={isNotificationModalVisible}
      setNotificationModalVisible={setNotificationModalVisible}
      onNotificationPress={() => setNotificationModalVisible(true)}
      onNavigateProfile={() => navigation.navigate('Profile')}
      onAcceptInvitation={handleAcceptInvitation}
      onRejectInvitation={handleRejectInvitation}
    />
  );
}
