import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StatusBar,
  RefreshControl,
  LayoutAnimation,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Check from 'lucide-react-native/dist/esm/icons/check';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import Search from 'lucide-react-native/dist/esm/icons/search';
import X from 'lucide-react-native/dist/esm/icons/x';
import { styles } from './CommunityScreen.styles';
import { Header, NotificationModal } from '../../../components/common';
import SheetModal from '../../../components/common/SheetModal';
import { EmptyState } from '../../../components/ui';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { CommunityPostSummary } from '../types';
import { BoardKey, SortKey, SORT_OPTIONS } from '../constants/board';
import PostListItem, { PostListDivider } from '../components/PostListItem';
import { PostListSkeleton } from '../components/CommunitySkeletons';
import HotPostTicker from '../components/HotPostTicker';

export interface CommunityScreenViewProps {
  posts: CommunityPostSummary[];
  hotPosts: CommunityPostSummary[];
  boards: readonly { key: BoardKey; label: string }[];
  selectedCategory: BoardKey;
  onSelectCategory: (category: BoardKey) => void;
  selectedSort: SortKey;
  onSelectSort: (sort: SortKey) => void;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onWritePost: () => void;
  onPostPress: (postId: string) => void;

  isLoading: boolean;
  isRefreshing: boolean;
  isFetchingNextPage: boolean;
  isError: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;

  user?: any;
  pendingRequests: any[];
  isNotificationModalVisible: boolean;
  setNotificationModalVisible: (visible: boolean) => void;
  onNotificationPress: () => void;
  onNavigateProfile: () => void;
  onAcceptInvitation: (requestId: number) => void;
  onRejectInvitation: (requestId: number) => void;
}

export default function CommunityScreenView({
  posts,
  hotPosts,
  boards,
  selectedCategory,
  onSelectCategory,
  selectedSort,
  onSelectSort,
  searchQuery,
  onSearchChange,
  onWritePost,
  onPostPress,
  isLoading,
  isRefreshing,
  isFetchingNextPage,
  isError,
  onRefresh,
  onLoadMore,
  user,
  pendingRequests,
  isNotificationModalVisible,
  setNotificationModalVisible,
  onNotificationPress,
  onNavigateProfile,
  onAcceptInvitation,
  onRejectInvitation,
}: CommunityScreenViewProps) {
  const selectedLabel =
    boards.find(board => board.key === selectedCategory)?.label ?? '';
  const sortLabel =
    SORT_OPTIONS.find(option => option.key === selectedSort)?.label ?? '';
  const [isSortSheetVisible, setSortSheetVisible] = useState(false);
  // 검색칸은 평소 아이콘으로 접혀 있고, 검색어가 있으면 펼친 채로 시작한다.
  const [isSearchOpen, setSearchOpen] = useState(searchQuery.length > 0);

  const openSearch = () => {
    // 검색칸이 옆으로 늘어나며 토글 자리를 차지한다.
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSearchOpen(true);
  };
  const closeSearch = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onSearchChange('');
    setSearchOpen(false);
  };

  const renderPostItem = useCallback(
    ({ item }: { item: CommunityPostSummary }) => (
      <PostListItem
        item={item}
        category={selectedCategory}
        onPress={onPostPress}
      />
    ),
    [onPostPress, selectedCategory],
  );

  const renderSeparator = useCallback(
    () => (
      <View style={styles.separatorFace}>
        <PostListDivider />
      </View>
    ),
    [],
  );

  const visibleHotPosts = useMemo(
    () => hotPosts.filter(post => post.likes > 0).slice(0, 3),
    [hotPosts],
  );

  // 게시판 토글·검색·정렬은 목록 밖 고정 바로 옮겼다. 여기에는 뜨는 글과 목록 면의 윗부분만 남는다.
  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderContainer}>
        {/* 시안(커뮤니티 A): 회색 바탕 위에 뜨는 글 카드, 그 아래 윗모서리가 둥근 흰 면이 목록을 담는다. */}
        {!searchQuery.trim() && visibleHotPosts.length > 0 ? (
          <HotPostTicker posts={visibleHotPosts} onPress={onPostPress} />
        ) : null}

        <View style={styles.sectionTop} />
      </View>
    ),
    [visibleHotPosts, searchQuery, onPostPress],
  );

  const listFooter = useMemo(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.listFooterLoading}>
        <Spinner color={tokens.colors.primary} />
      </View>
    );
  }, [isFetchingNextPage]);

  // 흰 면이 화면 맨 아래까지 이어지도록 글쓰기 단추 자리를 흰 칸으로 둔다.
  const listFooterWithRoom = (
    <View style={styles.listFoot}>
      {listFooter}
      <View style={styles.listFootRoom} />
    </View>
  );

  const listEmpty = useMemo(() => {
    if (isLoading) {
      return <PostListSkeleton />;
    }
    if (isError) {
      return (
        <EmptyState
          title="게시글을 불러오지 못했습니다"
          description="아래로 당겨 다시 시도해 주세요."
          loading={isRefreshing}
          actionLabel={isRefreshing ? undefined : '다시 시도'}
          onAction={onRefresh}
          style={styles.listStateBox}
        />
      );
    }
    return (
      <EmptyState
        title={searchQuery ? '검색 결과가 없습니다.' : '아직 게시글이 없어요'}
        description={searchQuery ? undefined : '첫 글을 작성해보세요!'}
        actionLabel={searchQuery ? '검색어 지우기' : undefined}
        onAction={searchQuery ? () => onSearchChange('') : undefined}
        style={styles.listStateBox}
      />
    );
  }, [
    isLoading,
    isError,
    searchQuery,
    isRefreshing,
    onRefresh,
    onSearchChange,
  ]);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={tokens.colors.white}
      />

      <Header
        nickname={user?.nickname}
        email={user?.email}
        pendingRequestsCount={pendingRequests.length}
        onNotificationPress={onNotificationPress}
        onNavigateProfile={onNavigateProfile}
        showDivider={false}
      />

      {/* 시안(커뮤니티 C): 흰 바탕 한 줄에 게시판 토글 · 검색 · 정렬. 셋 모두 높이 40의 회색 알약이다. */}
      <View style={styles.topBar}>
        {isSearchOpen ? (
          <View style={styles.searchOpen}>
            <Search
              size={normalize(18)}
              color={tokens.colors.textMuted}
              strokeWidth={2}
            />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={onSearchChange}
              placeholder={`${selectedLabel}에서 검색`}
              placeholderTextColor={tokens.colors.textMuted}
              accessibilityLabel={`${selectedLabel} 검색`}
              returnKeyType="search"
              autoFocus
            />
            <TouchableOpacity
              onPress={closeSearch}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="검색 닫기"
            >
              <X
                size={normalize(16)}
                color={tokens.colors.textLabel}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.boardToggle} accessibilityRole="tablist">
              {boards.map(board => {
                const on = board.key === selectedCategory;
                return (
                  <TouchableOpacity
                    key={board.key}
                    style={[styles.toggleTab, on && styles.toggleTabOn]}
                    onPress={() => onSelectCategory(board.key)}
                    // 보이는 높이는 32, 누르는 영역은 위아래 6씩 넓혀 44를 맞춘다.
                    hitSlop={{ top: 6, bottom: 6 }}
                    activeOpacity={0.8}
                    accessibilityRole="tab"
                    accessibilityLabel={board.label}
                    accessibilityState={{ selected: on }}
                  >
                    <Text
                      style={[styles.toggleText, on && styles.toggleTextOn]}
                    >
                      {board.label.replace(/게시판$/, '')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.topBarSpacer} />
            <TouchableOpacity
              style={styles.searchPill}
              onPress={openSearch}
              hitSlop={{ top: 2, bottom: 2, left: 2, right: 2 }}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="검색"
            >
              <Search
                size={normalize(18)}
                color={tokens.colors.text}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity
          style={styles.sortPill}
          onPress={() => setSortSheetVisible(true)}
          hitSlop={{ top: 2, bottom: 2 }}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`정렬: ${sortLabel}`}
        >
          <Text style={styles.sortPillText}>{sortLabel}</Text>
          <ChevronDown
            size={normalize(16)}
            color={tokens.colors.text}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        renderItem={renderPostItem}
        ItemSeparatorComponent={renderSeparator}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.postList}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooterWithRoom}
        ListEmptyComponent={
          <View style={styles.listEmptyFace}>{listEmpty}</View>
        }
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.4}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[tokens.colors.primary]}
            tintColor={tokens.colors.primary}
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={onWritePost}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="글쓰기"
      >
        <Plus
          size={normalize(20)}
          color={tokens.colors.white}
          strokeWidth={2.4}
        />
        <Text style={styles.fabText}>글쓰기</Text>
      </TouchableOpacity>

      {/* 고르면 바로 적용하고 닫는다. 기준 하나만 고르는 시트라 적용 단추를 두지 않는다. */}
      <SheetModal
        visible={isSortSheetVisible}
        title="정렬"
        onClose={() => setSortSheetVisible(false)}
      >
        <View
          style={styles.sortSheetBody}
          accessibilityRole="radiogroup"
          accessibilityLabel="정렬 기준"
        >
          {SORT_OPTIONS.map((option, index) => {
            const selected = selectedSort === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                style={[styles.sortRow, index > 0 && styles.sortRowDivider]}
                onPress={() => {
                  onSelectSort(option.key);
                  setSortSheetVisible(false);
                }}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                <Text
                  style={[styles.sortRowText, selected && styles.sortRowTextOn]}
                >
                  {option.label}
                </Text>
                {selected && (
                  <Check
                    size={normalize(22)}
                    color={tokens.colors.text}
                    strokeWidth={2.2}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </SheetModal>

      <NotificationModal
        visible={isNotificationModalVisible}
        onClose={() => setNotificationModalVisible(false)}
        invitations={pendingRequests}
        onAccept={onAcceptInvitation}
        onReject={onRejectInvitation}
      />
    </View>
  );
}
