import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  FlatList,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import Check from 'lucide-react-native/dist/esm/icons/check';
import { styles } from './CommunityScreen.styles';
import { Header, NotificationModal } from '../../../components/common';
import SheetModal from '../../../components/common/SheetModal';
import {
  EmptyState,
  SearchField,
  UnderlineTabs,
} from '../../../components/ui';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { CommunityPostSummary } from '../types';
import { BoardKey, SortKey, SORT_OPTIONS } from '../constants/board';
import PostListItem from '../components/PostListItem';
import { PostListSkeleton } from '../components/CommunitySkeletons';

/**
 * 지금 뜨는 글 한 줄. 테두리 카드를 가로로 굴리던 것을 순위 줄로 바꿨다 —
 * 세 줄이 한눈에 들어오고 첫 화면에 목록이 더 올라온다.
 */
const HotPostRow = ({
  post,
  rank,
  onPress,
}: {
  post: CommunityPostSummary;
  rank: number;
  onPress: (postId: string) => void;
}) => (
  <Pressable
    style={({ pressed }) => [styles.hotRow, pressed && styles.hotRowPressed]}
    onPress={() => onPress(String(post.id))}
    accessibilityRole="button"
    accessibilityLabel={`${rank}위, ${post.title}, 추천 ${post.likes}`}
  >
    <Text style={styles.hotRank}>{rank}</Text>
    <Text style={styles.hotTitle} numberOfLines={1}>
      {post.title}
    </Text>
    <Text style={styles.hotMeta}>{`추천 ${post.likes}`}</Text>
  </Pressable>
);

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

  const tabItems = useMemo(
    () => boards.map(board => ({ key: board.key, label: board.label })),
    [boards],
  );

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

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderContainer}>
        <UnderlineTabs
          items={tabItems}
          selectedKey={selectedCategory}
          onSelect={key => onSelectCategory(key as BoardKey)}
          variant="plain"
        />

        {!searchQuery.trim() && hotPosts.length > 0 ? (
          <>
            <View style={styles.hotSection}>
              <View style={styles.hotHead}>
                <Text style={styles.hotHeadTitle}>지금 뜨는 글</Text>
                <Text style={styles.hotHeadSub}>최근 24시간</Text>
              </View>
              {hotPosts.slice(0, 3).map((post, index) => (
                <HotPostRow
                  key={post.id}
                  post={post}
                  rank={index + 1}
                  onPress={onPostPress}
                />
              ))}
            </View>
            <View style={styles.band} />
          </>
        ) : null}

        {/* 검색과 정렬을 한 줄에 둔다. 정렬은 고를 때만 시트로 연다. */}
        <View style={styles.searchRow}>
          <SearchField
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder={`${selectedLabel}에서 검색`}
            accessibilityLabel={`${selectedLabel} 검색`}
            returnKeyType="search"
          />
          <TouchableOpacity
            style={styles.sortButton}
            onPress={() => setSortSheetVisible(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`정렬: ${sortLabel}`}
          >
            <Text style={styles.sortButtonText}>{sortLabel}</Text>
            <ChevronDown
              size={normalize(16)}
              color={tokens.colors.text}
              strokeWidth={2}
            />
          </TouchableOpacity>
        </View>
      </View>
    ),
    [
      tabItems,
      hotPosts,
      selectedCategory,
      selectedLabel,
      sortLabel,
      searchQuery,
      onSelectCategory,
      onSearchChange,
      onPostPress,
    ],
  );

  const listFooter = useMemo(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.listFooterLoading}>
        <Spinner color={tokens.colors.primary} />
      </View>
    );
  }, [isFetchingNextPage]);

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
      />

      <FlatList
        data={posts}
        renderItem={renderPostItem}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.postList}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        ListEmptyComponent={listEmpty}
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
          size={normalize(18)}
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
