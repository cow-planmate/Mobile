import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StatusBar,
  RefreshControl,
  LayoutAnimation,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import SlidersHorizontal from 'lucide-react-native/dist/esm/icons/sliders-horizontal';
import RotateCcw from 'lucide-react-native/dist/esm/icons/rotate-ccw';
import Search from 'lucide-react-native/dist/esm/icons/search';
import X from 'lucide-react-native/dist/esm/icons/x';
import { styles } from './CommunityScreen.styles';
import { shouldOpenCreateButton } from '../../itinerary/utils/createButtonCollapse';
import { Header, NotificationModal } from '../../../components/common';
import PopupModal from '../../../components/common/PopupModal';
import { EmptyState } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';
import { CommunityPostSummary } from '../types';
import {
  AnswerFilterKey,
  ANSWER_FILTERS,
  BoardKey,
  SortKey,
  SORT_OPTIONS,
} from '../constants/board';
import CollapsibleWriteButton from '../components/CollapsibleWriteButton';
import FilterOption from '../components/FilterOption';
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
  answerFilter: AnswerFilterKey;
  onApplyFilters: (sort: SortKey, answer: AnswerFilterKey) => void;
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
  answerFilter,
  onApplyFilters,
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
  const isQna = selectedCategory === 'qna';
  // 걸어 둔 조건 수. 기본값(최신순, 전체)이 아닌 것만 센다.
  const activeFilterCount =
    (selectedSort !== 'latest' ? 1 : 0) + (answerFilter !== 'all' ? 1 : 0);
  const [isFilterVisible, setFilterVisible] = useState(false);
  // 시트 안에서 고르는 값은 '보기'를 눌러야 적용한다.
  const [tempSort, setTempSort] = useState<SortKey>(selectedSort);
  const [tempAnswer, setTempAnswer] = useState<AnswerFilterKey>(answerFilter);
  const openFilter = () => {
    setTempSort(selectedSort);
    setTempAnswer(answerFilter);
    setFilterVisible(true);
  };
  const applyFilters = () => {
    onApplyFilters(tempSort, isQna ? tempAnswer : 'all');
    setFilterVisible(false);
  };
  const resetFilters = () => {
    setTempSort('latest');
    setTempAnswer('all');
  };
  // 검색칸은 평소 아이콘으로 접혀 있고, 검색어가 있으면 펼친 채로 시작한다.
  const [isSearchOpen, setSearchOpen] = useState(searchQuery.length > 0);
  // 목록을 내리는 동안에는 글쓰기 단추를 동그랗게 접어 글을 덜 가린다(여행기와 같은 규칙).
  const [isWriteOpen, setWriteOpen] = useState(true);
  const lastScrollOffset = useRef(0);
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      const previous = lastScrollOffset.current;
      lastScrollOffset.current = offset;
      setWriteOpen(open => shouldOpenCreateButton(previous, offset, open));
    },
    [],
  );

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
  // 글이 없고 불러오는 중도 아니면 목록 면(흰 면 윗띠·아랫띠)을 걷고, 안내 카드 한 장만 회색 바탕에 얹는다.
  const flatEmpty = posts.length === 0 && !isLoading;

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderContainer}>
        {/* 시안(커뮤니티 A): 회색 바탕 위에 뜨는 글 카드, 그 아래 윗모서리가 둥근 흰 면이 목록을 담는다. */}
        {!searchQuery.trim() && visibleHotPosts.length > 0 ? (
          <HotPostTicker posts={visibleHotPosts} onPress={onPostPress} />
        ) : null}

        {flatEmpty ? null : <View style={styles.sectionTop} />}
      </View>
    ),
    [visibleHotPosts, searchQuery, onPostPress, flatEmpty],
  );

  const listFooter = useMemo(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.listFooterLoading}>
        <Spinner color={'#1344FF'} />
      </View>
    );
  }, [isFetchingNextPage]);

  // 목록은 마지막 글에서 닫히고 아래 모서리가 둥글다. 그 밑 회색 자리는 글쓰기 단추가 가리지 않게 비워 둔다.
  const listFooterWithRoom = (
    <View>
      {listFooter}
      {flatEmpty ? null : <View style={styles.listFootClose} />}
      <View style={styles.listFootRoom} />
    </View>
  );

  // 정렬을 바꾸는 것은 조건이 아니라 순서라서, 글이 없는 이유는 답변 상태 조건만 따진다.
  const isFiltered = answerFilter !== 'all';

  const listEmpty = useMemo(() => {
    if (isLoading) {
      // 불러오는 중임을 바로 알리도록 기다리지 않고 그린다.
      return <PostListSkeleton delayMs={0} />;
    }
    if (isError) {
      return (
        <EmptyState
          title="게시글을 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          loading={isRefreshing}
          actionLabel={isRefreshing ? undefined : '다시 시도'}
          onAction={onRefresh}
          style={flatEmpty ? styles.listStateCard : styles.listStateBox}
        />
      );
    }
    if (isFiltered) {
      return (
        <EmptyState
          title="조건에 맞는 글이 없어요"
          description="필터를 바꿔 보세요."
          actionLabel="조건 지우기"
          onAction={() => onApplyFilters('latest', 'all')}
          style={flatEmpty ? styles.listStateCard : styles.listStateBox}
        />
      );
    }
    return (
      <EmptyState
        title={searchQuery ? '검색 결과가 없어요' : '아직 게시글이 없어요'}
        description={
          searchQuery
            ? '다른 검색어로 다시 찾아보세요.'
            : '첫 글을 작성해 보세요.'
        }
        actionLabel={searchQuery ? '검색어 지우기' : undefined}
        onAction={searchQuery ? () => onSearchChange('') : undefined}
        style={flatEmpty ? styles.listStateCard : styles.listStateBox}
      />
    );
  }, [
    isLoading,
    isError,
    isFiltered,
    onApplyFilters,
    searchQuery,
    isRefreshing,
    onRefresh,
    onSearchChange,
    flatEmpty,
  ]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />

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
            <Search size={normalize(18)} color={'#6B7280'} strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={onSearchChange}
              placeholder={`${selectedLabel}에서 검색`}
              placeholderTextColor={'#6B7280'}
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
              <X size={normalize(16)} color={'#4B5563'} strokeWidth={2} />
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
              <Search size={normalize(18)} color={'#1A1A1A'} strokeWidth={2} />
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity
          style={styles.filterButton}
          onPress={openFilter}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={
            activeFilterCount > 0
              ? `필터, ${activeFilterCount}개 적용됨`
              : '필터'
          }
        >
          <SlidersHorizontal
            size={normalize(18)}
            color={'#1A1A1A'}
            strokeWidth={1.8}
          />
          <Text style={styles.filterButtonText}>필터</Text>
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text
                style={styles.filterBadgeText}
                maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
              >
                {activeFilterCount}
              </Text>
            </View>
          )}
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
        onScroll={handleScroll}
        scrollEventThrottle={16}
        ListFooterComponent={listFooterWithRoom}
        ListEmptyComponent={
          flatEmpty ? (
            listEmpty
          ) : (
            <View style={styles.listEmptyFace}>{listEmpty}</View>
          )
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
            colors={['#1344FF']}
            tintColor={'#1344FF'}
          />
        }
      />

      <CollapsibleWriteButton open={isWriteOpen} onPress={onWritePost} />

      {/* 여행기 상세 필터와 같은 틀. 질문 게시판만 답변 상태 줄이 더 있다. */}
      <PopupModal
        visible={isFilterVisible}
        accessibilityLabel="필터"
        onClose={() => setFilterVisible(false)}
        headerAction={
          <TouchableOpacity
            style={styles.resetLink}
            onPress={resetFilters}
            hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="필터 초기화"
          >
            <RotateCcw
              size={normalize(16)}
              color={'#4B5563'}
              strokeWidth={1.8}
            />
            <Text style={styles.resetLinkText}>초기화</Text>
          </TouchableOpacity>
        }
        footer={
          <>
            <View style={styles.footerDivider} />
            <TouchableOpacity
              style={styles.applyButton}
              onPress={applyFilters}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="필터 적용"
            >
              <Text style={styles.applyButtonText}>게시글 보기</Text>
            </TouchableOpacity>
          </>
        }
      >
        <View style={styles.headerDivider} />
        <ScrollView
          style={styles.filterBody}
          contentContainerStyle={styles.filterBodyContent}
          showsVerticalScrollIndicator={false}
        >
          {isQna ? (
            <View style={[styles.filterSection, styles.filterSectionLine]}>
              <Text style={styles.filterSectionLabel}>답변 상태</Text>
              <View
                style={styles.optionsRow}
                accessibilityRole="radiogroup"
                accessibilityLabel="답변 상태"
              >
                {ANSWER_FILTERS.map(option => (
                  <FilterOption
                    key={option.key}
                    label={option.label}
                    selected={tempAnswer === option.key}
                    onPress={() => setTempAnswer(option.key)}
                    showCheck
                  />
                ))}
              </View>
            </View>
          ) : null}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionLabel}>정렬</Text>
            <View
              style={styles.optionsRow}
              accessibilityRole="radiogroup"
              accessibilityLabel="정렬 기준"
            >
              {SORT_OPTIONS.map(option => (
                <FilterOption
                  key={option.key}
                  label={option.label}
                  selected={tempSort === option.key}
                  onPress={() => setTempSort(option.key)}
                  showCheck
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </PopupModal>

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
