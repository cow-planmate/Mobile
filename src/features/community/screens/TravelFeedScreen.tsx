import React, {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Text,
  AccessibilityInfo,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import SlidersHorizontal from 'lucide-react-native/dist/esm/icons/sliders-horizontal';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import Check from 'lucide-react-native/dist/esm/icons/check';
import X from 'lucide-react-native/dist/esm/icons/x';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import { useAuthStore } from '../../../store/useAuthStore';
import { useAlert } from '../../../contexts/AlertContext';
import { Header, NotificationModal } from '../../../components/common';
import SheetModal from '../../../components/common/SheetModal';
import { SearchField } from '../../../components/ui';
import TravelFeedList, { TravelFeedItem } from '../components/TravelFeedList';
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
} from '../hooks/queries';
import {
  formatDuration,
  orderLabelsFor,
} from '../services/communityApi';
import { resolveAvatarUrl } from '../utils/avatar';
import { buildFeedRegionOptions } from '../utils/feedRegions';
import { FeedFilterParams } from '../types';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import {
  acceptedInviteTarget,
  describeAcceptResult,
  describeRejectResult,
} from '../../../utils/collaborationRequest';
import {
  CREATE_BUTTON_COLLAPSED,
  shouldOpenCreateButton,
} from '../../itinerary/utils/createButtonCollapse';

const FEED_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?w=800';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// 접고 펼치는 데 걸리는 시간. 단추 하나가 움직이는 것이라 길게 잡으면 굼뜬다.
const CREATE_BUTTON_MOTION_MS = 240;

const DURATION_RANGES: Record<string, { minDays?: number; maxDays?: number }> =
  {
    '1일': { minDays: 1, maxDays: 1 },
    '2-3일': { minDays: 2, maxDays: 3 },
    '4일 이상': { minDays: 4 },
  };

const SORT_PARAMS: Record<string, string> = {
  최신순: 'latest',
  인기순: 'views',
  좋아요순: 'likes',
  가져가기순: 'forks',
};

const ALL = '전체';

/**
 * 상세 필터에 늘 펴 두는 지역. 웹과 같은 열일곱 시·도다.
 *
 * 서버는 글이 있는 지역만 세어 주므로 그것만 늘어놓으면 목록이 들쭉날쭉하고,
 * 방금 비워진 지역은 고를 수조차 없다. 이름은 regionCoords가 이미 쓰는 축약형과
 * 같아야 지도 좌표가 붙는다.
 */
const FEED_REGIONS = [
  '서울',
  '부산',
  '인천',
  '대구',
  '대전',
  '광주',
  '울산',
  '세종',
  '경기',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남',
  '경북',
  '경남',
  '제주',
];
const TAGS = ['#뚜벅이최적화', '#극한의J', '#여유로운P', '#동선낭비없는'];
const DURATIONS = [ALL, '1일', '2-3일', '4일 이상'];
const SORT_OPTIONS = ['최신순', '인기순', '좋아요순', '가져가기순'];

/** '가져가기순'은 정렬 이름이고, 화면에서는 웹과 같이 '가져간 순'으로 읽힌다. */
const quickSortLabel = (option: string) =>
  option === '가져가기순' ? '가져간 순' : option;

/** 목록 위 정렬 단추에 적는 이름. 순서를 뒤집었으면 그것도 함께 적는다. */
const sortButtonLabel = (sortBy: string, order: 'asc' | 'desc') => {
  if (order === 'desc') return quickSortLabel(sortBy);
  const asc = orderLabelsFor(sortBy).asc;
  return sortBy === '최신순' ? asc : `${quickSortLabel(sortBy)} · ${asc}`;
};

/**
 * 시트 안의 선택 칩. 회색 면이 기본이고 고른 것만 검정으로 채운다 —
 * 파랑은 시트 아래 '적용하기' 하나에만 쓴다.
 */
const FilterOption = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[styles.option, selected && styles.optionSelected]}
    onPress={onPress}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityState={{ selected }}
  >
    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function TravelFeedScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('최신순');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterRegion, setFilterRegion] = useState(ALL);
  const [filterDuration, setFilterDuration] = useState(ALL);

  const [isFilterModalVisible, setFilterModalVisible] = useState(false);
  const [isSortModalVisible, setSortModalVisible] = useState(false);
  const [isNotificationModalVisible, setNotificationModalVisible] =
    useState(false);
  const { data: pendingRequests = [] } = usePendingInvitations(!!user);
  const pendingInvitations = usePendingInvitationActions();

  const [tempSortBy, setTempSortBy] = useState('최신순');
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

  // 정렬과 순서는 정렬 단추가 맡으므로 필터로 세지 않는다.
  const isFilterApplied =
    filterDuration !== ALL || filterRegion !== ALL || !!selectedTag;
  const activeFilterCount =
    (filterDuration !== ALL ? 1 : 0) +
    (filterRegion !== ALL ? 1 : 0) +
    (selectedTag ? 1 : 0);

  /** 목록 위에 늘어놓는 걸어 둔 조건. ×를 누르면 그 조건만 푼다. */
  const appliedChips = [
    filterRegion !== ALL && {
      key: 'region',
      label: filterRegion,
      clear: () => setFilterRegion(ALL),
    },
    filterDuration !== ALL && {
      key: 'duration',
      label: filterDuration,
      clear: () => setFilterDuration(ALL),
    },
    selectedTag && {
      key: 'tag',
      label: selectedTag,
      clear: () => setSelectedTag(null),
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 목록을 내리는 동안에는 여행기 쓰기 단추를 동그랗게 접어 카드를 덜 가린다.
  // 펼친 너비와 글자 너비는 첫 배치에서 재 둔다 — 글자 크기 설정에 따라
  // 달라지므로 숫자로 박지 않는다.
  const [isCreateOpen, setCreateOpen] = useState(true);
  const [createWidth, setCreateWidth] = useState<number | null>(null);
  const [createLabelWidth, setCreateLabelWidth] = useState<number | null>(null);
  // 1이면 펼침, 0이면 접힘. UI 스레드에서 돌려 목록이 스크롤되는 중에도
  // 자바스크립트 부하와 상관없이 프레임이 끊기지 않게 한다.
  const createProgress = useSharedValue(1);
  const lastFeedOffset = useRef(0);
  const reduceMotion = useRef(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (alive) reduceMotion.current = enabled;
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        reduceMotion.current = enabled;
      },
    );
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    createProgress.value = withTiming(isCreateOpen ? 1 : 0, {
      duration: reduceMotion.current ? 0 : CREATE_BUTTON_MOTION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [isCreateOpen, createProgress]);

  // normalize는 UI 스레드에서 부를 수 없어 애니메이션 밖에서 미리 계산한다.
  const createPaddingOpen = normalize(16);
  const createDiameter = normalize(CREATE_BUTTON_COLLAPSED);
  const createLabelGap = normalize(6);

  const createButtonStyle = useAnimatedStyle(() => ({
    paddingHorizontal: interpolate(
      createProgress.value,
      [0, 1],
      [0, createPaddingOpen],
    ),
    ...(createWidth !== null && {
      width: interpolate(
        createProgress.value,
        [0, 1],
        [createDiameter, createWidth],
      ),
    }),
  }));

  // 글자는 단추가 줄어들기 전에 먼저 사라지고, 펼칠 때는 거의 다 펴진 뒤에
  // 나타난다. 줄어드는 도중 글자가 잘려 "…"로 보이는 순간이 없게 한다.
  const createLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(createProgress.value, [0, 0.55, 1], [0, 0, 1]),
    ...(createLabelWidth !== null && {
      width: interpolate(createProgress.value, [0, 1], [0, createLabelWidth]),
      marginLeft: interpolate(createProgress.value, [0, 1], [0, createLabelGap]),
    }),
  }));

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
  const totalCount = feedQuery.data?.pages[0]?.totalElements;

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
      showAlert({ title: '수락 완료', message: describeAcceptResult(type) });
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await pendingInvitations.removeIfProcessed(requestId, e)) {
        showAlert({
          title: '이미 처리된 요청',
          message: '처리된 요청을 알림 목록에서 정리했어요.',
        });
        return;
      }
      showAlert({ title: '오류', message: '수락하지 못했어요.' });
    }
  };

  const handleReject = async (requestId: number) => {
    const type = findRequestType(requestId);
    try {
      await rejectInvitation(requestId);
      showAlert({ title: '거절 완료', message: describeRejectResult(type) });
      await pendingInvitations.remove(requestId);
      if (pendingRequests.length <= 1) {
        setNotificationModalVisible(false);
      }
    } catch (e) {
      if (await pendingInvitations.removeIfProcessed(requestId, e)) {
        showAlert({
          title: '이미 처리된 요청',
          message: '처리된 요청을 알림 목록에서 정리했어요.',
        });
        return;
      }
      showAlert({ title: '오류', message: '거절하지 못했어요.' });
    }
  };

  const onNotificationPress = () => {
    if (pendingRequests.length === 0) {
      showAlert({ title: '알림', message: '새로운 알림이 없어요.' });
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

  const handleCreateFeed = () => {
    if (!user) {
      showAlert({
        title: '로그인 필요',
        message: '여행기를 쓰려면 로그인이 필요해요.',
      });
      return;
    }
    navigation.navigate('FeedCreate');
  };

  const openFilterModal = () => {
    setTempDuration(filterDuration);
    setTempTag(selectedTag);
    setTempRegion(filterRegion);
    setFilterModalVisible(true);
  };

  const applyFilters = () => {
    setFilterDuration(tempDuration);
    setSelectedTag(tempTag);
    setFilterRegion(tempRegion);
    setFilterModalVisible(false);
  };

  const resetFilters = () => {
    setTempDuration(ALL);
    setTempTag(null);
    setTempRegion(ALL);
  };

  const openSortModal = () => {
    setTempSortBy(sortBy);
    setTempSortOrder(sortOrder);
    setSortModalVisible(true);
  };

  const applySort = () => {
    setSortBy(tempSortBy);
    setSortOrder(tempSortOrder);
    setSortModalVisible(false);
  };

  const currentSortLabel = sortButtonLabel(sortBy, sortOrder);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={tokens.colors.white} />
      <Header
        nickname={user?.nickname}
        email={user?.email}
        pendingRequestsCount={pendingRequests.length}
        onNotificationPress={onNotificationPress}
        onNavigateProfile={onNavigateProfile}
      />

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <SearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="제목, 지역, 작성자로 검색"
            accessibilityLabel="여행기 검색"
            returnKeyType="search"
          />
          <TouchableOpacity
            style={styles.iconButton}
            onPress={openFilterModal}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              activeFilterCount > 0
                ? `상세 필터, ${activeFilterCount}개 적용됨`
                : '상세 필터'
            }
          >
            <SlidersHorizontal
              size={normalize(22)}
              color={tokens.colors.text}
              strokeWidth={1.8}
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* 개수와 걸어 둔 조건은 왼쪽, 정렬은 오른쪽 끝. 한 줄로 끝낸다. */}
        <View style={styles.resultRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.resultScroll}
            contentContainerStyle={styles.resultScrollContent}
          >
            {totalCount !== undefined && (
              <Text style={styles.resultCount}>
                {`${totalCount.toLocaleString()}개`}
              </Text>
            )}
            {appliedChips.map(chip => (
              <TouchableOpacity
                key={chip.key}
                style={styles.appliedChip}
                onPress={chip.clear}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`${chip.label} 필터 지우기`}
              >
                <Text style={styles.appliedChipText}>{chip.label}</Text>
                <X
                  size={normalize(16)}
                  color={tokens.colors.textLabel}
                  strokeWidth={2}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={openSortModal}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`정렬: ${currentSortLabel}`}
          >
            <Text style={styles.sortButtonText}>{currentSortLabel}</Text>
            <ChevronDown
              size={normalize(16)}
              color={tokens.colors.text}
              strokeWidth={2}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.band} />

        <View style={styles.content}>
          <TravelFeedList
            items={feedItems}
            onItemPress={handleFeedItemPress}
            isLoading={feedQuery.isLoading}
            isError={feedQuery.isError}
            isLoadingMore={feedQuery.isFetchingNextPage}
            isRefreshing={
              feedQuery.isRefetching && !feedQuery.isFetchingNextPage
            }
            isFiltered={isFilterApplied || !!debouncedQuery}
            onRefresh={() => feedQuery.refetch()}
            onLoadMore={handleLoadMore}
            onScrollOffset={handleFeedScroll}
          />
        </View>

        <AnimatedTouchable
          style={[styles.createButton, createButtonStyle]}
          onLayout={event => {
            if (createWidth === null) {
              setCreateWidth(event.nativeEvent.layout.width);
            }
          }}
          onPress={handleCreateFeed}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="여행기 쓰기"
        >
          <Plus size={20} color={tokens.colors.white} />
          {/* 접힐 때 글자 너비까지 0으로 줄여야 +가 한가운데에 온다 */}
          <Animated.Text
            style={[styles.createButtonText, createLabelStyle]}
            numberOfLines={1}
            onLayout={event => {
              if (createLabelWidth === null) {
                setCreateLabelWidth(event.nativeEvent.layout.width);
              }
            }}
          >
            여행기 쓰기
          </Animated.Text>
        </AnimatedTouchable>
      </View>

      <SheetModal
        visible={isFilterModalVisible}
        title="상세 필터"
        onClose={() => setFilterModalVisible(false)}
        maxHeightRatio={0.8}
        headerAction={
          <TouchableOpacity
            style={styles.resetLink}
            onPress={resetFilters}
            hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="필터 초기화"
          >
            <Text style={styles.resetLinkText}>초기화</Text>
          </TouchableOpacity>
        }
        footer={
          <TouchableOpacity
            style={styles.applyButton}
            onPress={applyFilters}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="필터 적용"
          >
            <Text style={styles.applyButtonText}>적용하기</Text>
          </TouchableOpacity>
        }
      >
        <ScrollView
          style={styles.bottomSheetBody}
          contentContainerStyle={styles.bottomSheetBodyContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionLabel}>지역</Text>
            <View style={styles.optionsRow}>
              {regions.map(region => (
                <FilterOption
                  key={region}
                  label={region}
                  selected={tempRegion === region}
                  onPress={() => setTempRegion(region)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterSectionLabel}>여행 기간</Text>
            <View style={styles.optionsRow}>
              {DURATIONS.map(duration => (
                <FilterOption
                  key={duration}
                  label={duration}
                  selected={tempDuration === duration}
                  onPress={() => setTempDuration(duration)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterSectionLabel}>여행 스타일</Text>
            <View style={styles.optionsRow}>
              <FilterOption
                label={ALL}
                selected={tempTag === null}
                onPress={() => setTempTag(null)}
              />
              {TAGS.map(tag => (
                <FilterOption
                  key={tag}
                  label={tag}
                  selected={tempTag === tag}
                  onPress={() => setTempTag(tag)}
                />
              ))}
            </View>
          </View>

        </ScrollView>
      </SheetModal>

      {/* 정렬 기준 넷과 순서. 상세 필터에서 옮겨 와 목록 위 단추 하나로 연다. */}
      <SheetModal
        visible={isSortModalVisible}
        title="정렬"
        onClose={() => setSortModalVisible(false)}
        footer={
          <TouchableOpacity
            style={styles.applyButton}
            onPress={applySort}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="정렬 적용"
          >
            <Text style={styles.applyButtonText}>적용하기</Text>
          </TouchableOpacity>
        }
      >
        <View accessibilityRole="radiogroup" accessibilityLabel="정렬 기준">
          {SORT_OPTIONS.map(option => {
            const selected = tempSortBy === option;
            return (
              <TouchableOpacity
                key={option}
                style={styles.sortRow}
                onPress={() => setTempSortBy(option)}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                <Text
                  style={[styles.sortRowText, selected && styles.sortRowTextOn]}
                >
                  {quickSortLabel(option)}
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
        <View style={styles.sortBand} />
        <View style={styles.sortOrderSection}>
          <Text style={styles.filterSectionLabel}>순서</Text>
          <View style={styles.optionsRow}>
            {(['desc', 'asc'] as const).map(order => (
              <FilterOption
                key={order}
                label={orderLabelsFor(tempSortBy)[order]}
                selected={tempSortOrder === order}
                onPress={() => setTempSortOrder(order)}
              />
            ))}
          </View>
        </View>
      </SheetModal>

      <NotificationModal
        visible={isNotificationModalVisible}
        onClose={() => setNotificationModalVisible(false)}
        invitations={pendingRequests}
        onAccept={handleAccept}
        onReject={handleReject}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  body: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  createButton: {
    position: 'absolute',
    right: normalize(20),
    bottom: normalize(20),
    height: normalize(CREATE_BUTTON_COLLAPSED),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...tokens.shadows.md,
  },
  createButtonText: {
    color: tokens.colors.white,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
  },
  // 검색칸 + 필터 아이콘. 테두리 상자 없이 회색 면 하나와 아이콘만 둔다.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.xs),
    paddingLeft: normalize(tokens.spacing.m),
    paddingRight: normalize(tokens.spacing.xs),
    paddingVertical: normalize(tokens.spacing.xs),
    backgroundColor: tokens.colors.white,
  },
  // 터치 영역 48은 좁은 화면 보정(0.95배)을 받지 않게 숫자 그대로 둔다.
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 걸어 둔 조건 수. 경고가 아니라 상태라서 파랑 대신 검정이다.
  filterBadge: {
    position: 'absolute',
    top: 7,
    right: 6,
    minWidth: 16,
    height: 16,
    paddingHorizontal: normalize(tokens.spacing.xs),
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.text,
  },
  filterBadgeText: {
    fontSize: tokens.fontSize.xxs,
    lineHeight: 12,
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
    fontVariant: ['tabular-nums'],
  },

  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingBottom: normalize(tokens.spacing.xs),
    backgroundColor: tokens.colors.white,
  },
  resultScroll: {
    flex: 1,
  },
  resultScrollContent: {
    alignItems: 'center',
    gap: normalize(6),
    paddingLeft: normalize(tokens.spacing.m),
  },
  resultCount: {
    marginRight: normalize(tokens.spacing.xs),
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: normalize(32),
    paddingLeft: normalize(12),
    paddingRight: normalize(tokens.spacing.s),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.pageGround,
  },
  appliedChipText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.text,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 48,
    paddingHorizontal: normalize(12),
  },
  sortButtonText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  // 조작부와 목록을 가르는 회색 띠. 선은 긋지 않는다.
  band: {
    height: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },

  bottomSheetBody: {
    flexShrink: 1,
  },
  bottomSheetBodyContent: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(tokens.spacing.s),
  },
  filterSection: {
    marginBottom: normalize(28),
  },
  filterSectionLabel: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    marginBottom: normalize(12),
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(tokens.spacing.s),
  },
  option: {
    height: normalize(36),
    justifyContent: 'center',
    paddingHorizontal: normalize(14),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.pageGround,
  },
  optionSelected: {
    backgroundColor: tokens.colors.text,
  },
  // 회색 면 위 글자라 textLabel(6.8:1)을 쓴다.
  optionText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  optionTextSelected: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.white,
  },
  resetLink: {
    minHeight: 48,
    justifyContent: 'center',
  },
  resetLinkText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  applyButton: {
    height: 56,
    borderRadius: tokens.radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: tokens.colors.primary,
  },
  applyButtonText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.white,
  },

  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: normalize(tokens.spacing.m),
  },
  sortRowText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textLabel,
  },
  sortRowTextOn: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  sortBand: {
    height: normalize(tokens.spacing.s),
    marginTop: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },
  sortOrderSection: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(20),
    paddingBottom: normalize(tokens.spacing.s),
  },
});
