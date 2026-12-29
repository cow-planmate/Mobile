import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useNotificationCount } from '../../notification';
import { AnswerFilterKey, BOARDS, BoardKey, SortKey } from '../constants/board';
import { CommunityStackParamList } from '../../../navigation/types';
import { postsQueryKey, useHotPosts, usePosts } from '../hooks/queries';
import CommunityScreenView from './CommunityScreen.view';

const SEARCH_DEBOUNCE_MS = 350;
// 답변 상태로 거른 목록이 이보다 짧으면 다음 쪽을 이어 받는다.
const FILTERED_MIN_ITEMS = 8;

export default function CommunityScreen() {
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
  const notificationCount = useNotificationCount(!!user);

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

  // 화면으로 돌아오면 보던 목록과 자리를 그대로 두고, 새 글은 뒤에서 받아 바꿔 넣는다.
  // 처음 열 때는 위 쿼리가 이미 받으므로 건너뛴다.
  const postsKeyRef = useRef<readonly unknown[]>([]);
  postsKeyRef.current = postsQueryKey(category, sort, debouncedQuery);
  const refetchHot = useRef(hotPostsQuery.refetch);
  refetchHot.current = hotPostsQuery.refetch;
  const hasFocusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedOnce.current) {
        void queryClient.invalidateQueries({
          queryKey: postsKeyRef.current,
          exact: true,
        });
        void refetchHot.current();
      }
      hasFocusedOnce.current = true;
    }, [queryClient]),
  );

  // 서버에 답변 상태 조건이 없어, 받아 온 글에서 거른다.
  const posts = useMemo(() => {
    const all = postsQuery.data?.pages.flatMap(page => page.items) ?? [];
    if (answerFilter === 'all') return all;
    return all.filter(post =>
      answerFilter === 'done' ? !!post.isAnswered : !post.isAnswered,
    );
  }, [postsQuery.data, answerFilter]);

  // 거르고 나면 한 화면을 못 채울 수 있어, 조건이 있으면 다음 쪽을 이어 받아 채운다.
  // 다음 쪽을 못 받은 뒤에는 이어 받지 않는다.
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = postsQuery;
  useEffect(() => {
    if (
      answerFilter !== 'all' &&
      !isFetchNextPageError &&
      posts.length < FILTERED_MIN_ITEMS &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [
    answerFilter,
    isFetchNextPageError,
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

  // 위쪽 당김 표시는 사용자가 직접 당겼을 때만 돈다. 돌아와서 뒤에서 받을 때는 돌지 않는다.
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
      isLoading={postsQuery.isLoading}
      isRefreshing={isPulling}
      isFetchingNextPage={postsQuery.isFetchingNextPage}
      isError={postsQuery.isError}
      onRefresh={handleRefresh}
      onLoadMore={handleLoadMore}
      user={user}
      pendingRequestsCount={notificationCount}
      onNotificationPress={() => navigation.navigate('Notification')}
      onNavigateProfile={() => navigation.navigate('Profile')}
    />
  );
}
