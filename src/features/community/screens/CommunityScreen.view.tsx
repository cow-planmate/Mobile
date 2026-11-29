import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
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
  SectionHeader,
  UnderlineTabs,
} from '../../../components/ui';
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

  const visibleHotPosts = useMemo(
    () => hotPosts.filter(post => post.likes > 0).slice(0, 3),
    [hotPosts],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderContainer}>
        {/* 게시판 둘이 폭을 반씩 나눈다. 상단바와 한 덩어리로 보이게 위아래 선 없이 둔다. */}
        <UnderlineTabs
          items={tabItems}
          selectedKey={selectedCategory}
          onSelect={key => onSelectCategory(key as BoardKey)}
          scrollable={false}
          variant="plain"
        />
        <View style={styles.band} />

        {/* 섹션 사이는 회색 띠, 머릿줄 아래는 진한 선. 뜨는 글은 한 줄로 줄여 목록에 자리를 넘긴다. */}
        {!searchQuery.trim() && visibleHotPosts.length > 0 ? (
          <>
            <HotPostTicker posts={visibleHotPosts} onPress={onPostPress} />
            <View style={styles.band} />
          </>
        ) : null}

        {/* 정렬은 머릿줄 오른쪽에 두고 고를 때만 시트로 연다. */}
        <SectionHeader
          title="전체 글"
          right={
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
          }
          style={[styles.sectionHead, styles.sectionHeadWithAction]}
        />
        <View style={styles.searchRow}>
          <SearchField
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder={`${selectedLabel}에서 검색`}
            accessibilityLabel={`${selectedLabel} 검색`}
            returnKeyType="search"
          />
        </View>
      </View>
    ),
    [
      tabItems,
      visibleHotPosts,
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
        showDivider={false}
      />

      <FlatList
        data={posts}
        renderItem={renderPostItem}
        ItemSeparatorComponent={PostListDivider}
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
