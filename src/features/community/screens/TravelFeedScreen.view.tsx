import React, { ComponentProps } from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Text,
  TextInput,
  LayoutChangeEvent,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Search from 'lucide-react-native/dist/esm/icons/search';
import SlidersHorizontal from 'lucide-react-native/dist/esm/icons/sliders-horizontal';
import Pen from 'lucide-react-native/dist/esm/icons/pen';
import RotateCcw from 'lucide-react-native/dist/esm/icons/rotate-ccw';
import { Header, NotificationModal } from '../../../components/common';
import PopupModal from '../../../components/common/PopupModal';
import FilterOption from '../components/FilterOption';
import TravelFeedList, { TravelFeedItem } from '../components/TravelFeedList';
import { ALL, DURATIONS, SORT_CHOICES, TAGS } from '../constants/travelFeed';
import { normalize } from '../../../utils/normalize';
import { styles } from './TravelFeedScreen.styles';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

type AnimatedStyle = ReturnType<typeof useAnimatedStyle>;
type SortOrder = 'asc' | 'desc';

/** 예전에 목록 위에 늘어놓던 조건 칩. 화면은 더 이상 그리지 않는다. */
export interface AppliedChip {
  key: string;
  label: string;
  clear: () => void;
}

export interface TravelFeedScreenViewProps {
  nickname?: string;
  email?: string;
  pendingRequests: ComponentProps<typeof NotificationModal>['invitations'];
  onNotificationPress: () => void;
  onNavigateProfile: () => void;

  searchQuery: string;
  onChangeSearchQuery: (text: string) => void;
  activeFilterCount: number;
  onOpenFilter: () => void;
  /** 더 이상 쓰지 않는다. 필터 창 단추는 resultCount를 쓴다. */
  totalCount?: number;
  /** 더 이상 그리지 않는다. */
  appliedChips?: AppliedChip[];
  /** 필터 창에서 지금 고른 조건으로 걸러지는 여행기 수. 아직 모르면 비운다. */
  resultCount?: number;
  /** 조건에 맞는 결과가 없을 때 '조건 지우기'가 부른다. */
  onClearFilters?: () => void;

  feedItems: TravelFeedItem[];
  onItemPress: (item: TravelFeedItem) => void;
  isLoading: boolean;
  isError: boolean;
  isLoadingMore: boolean;
  isRefreshing: boolean;
  isFiltered: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
  onScrollOffset: (offsetY: number) => void;

  createButtonStyle: AnimatedStyle;
  createLabelStyle: AnimatedStyle;
  onCreateButtonLayout: (event: LayoutChangeEvent) => void;
  onCreateLabelLayout: (event: LayoutChangeEvent) => void;
  onCreatePress: () => void;

  isFilterVisible: boolean;
  onCloseFilter: () => void;
  regions: string[];
  tempRegion: string;
  onSelectRegion: (region: string) => void;
  tempDuration: string;
  onSelectDuration: (duration: string) => void;
  tempTag: string | null;
  onSelectTag: (tag: string | null) => void;
  onResetFilters: () => void;
  onApplyFilters: () => void;

  tempSortBy: string;
  onSelectSortBy: (sortBy: string) => void;
  tempSortOrder: SortOrder;
  onSelectSortOrder: (order: SortOrder) => void;

  isNotificationVisible: boolean;
  onCloseNotification: () => void;
  onAccept: (requestId: number) => void;
  onReject: (requestId: number) => void;
}

export default function TravelFeedScreenView({
  nickname,
  email,
  pendingRequests,
  onNotificationPress,
  onNavigateProfile,
  searchQuery,
  onChangeSearchQuery,
  activeFilterCount,
  onOpenFilter,
  resultCount,
  onClearFilters,
  feedItems,
  onItemPress,
  isLoading,
  isError,
  isLoadingMore,
  isRefreshing,
  isFiltered,
  onRefresh,
  onLoadMore,
  onScrollOffset,
  createButtonStyle,
  createLabelStyle,
  onCreateButtonLayout,
  onCreateLabelLayout,
  onCreatePress,
  isFilterVisible,
  onCloseFilter,
  regions,
  tempRegion,
  onSelectRegion,
  tempDuration,
  onSelectDuration,
  tempTag,
  onSelectTag,
  onResetFilters,
  onApplyFilters,
  tempSortBy,
  onSelectSortBy,
  tempSortOrder,
  onSelectSortOrder,
  isNotificationVisible,
  onCloseNotification,
  onAccept,
  onReject,
}: TravelFeedScreenViewProps) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />
      <Header
        nickname={nickname}
        email={email}
        pendingRequestsCount={pendingRequests.length}
        onNotificationPress={onNotificationPress}
        onNavigateProfile={onNavigateProfile}
        showDivider={false}
      />

      <View style={styles.body}>
        {/* 시안(여행기 B): 흰 바탕에 검색칸과 '필터' 단추가 한 줄. 둘 다 높이 40, 모서리 12의 회색 면이다. */}
        <View style={styles.searchRow}>
          <View style={styles.searchField}>
            <Search size={normalize(18)} color={'#6B7280'} strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={onChangeSearchQuery}
              placeholder="제목, 지역, 작성자로 검색"
              placeholderTextColor={'#6B7280'}
              accessibilityLabel="여행기 검색"
              returnKeyType="search"
            />
          </View>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={onOpenFilter}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              activeFilterCount > 0
                ? `상세 필터, ${activeFilterCount}개 적용됨`
                : '상세 필터'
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
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <TravelFeedList
            items={feedItems}
            onItemPress={onItemPress}
            isLoading={isLoading}
            isError={isError}
            isLoadingMore={isLoadingMore}
            isRefreshing={isRefreshing}
            isFiltered={isFiltered}
            onRefresh={onRefresh}
            onLoadMore={onLoadMore}
            onScrollOffset={onScrollOffset}
            onClearFilters={onClearFilters}
          />
        </View>

        <AnimatedTouchable
          style={[styles.createButton, createButtonStyle]}
          onLayout={onCreateButtonLayout}
          onPress={onCreatePress}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="여행기 쓰기"
        >
          <Pen size={normalize(18)} color={'#FFFFFF'} strokeWidth={2.2} />
          {/* 접힐 때 글자 너비까지 0으로 줄여야 아이콘이 한가운데에 온다 */}
          <Animated.Text
            style={[styles.createButtonText, createLabelStyle]}
            numberOfLines={1}
            onLayout={onCreateLabelLayout}
          >
            글쓰기
          </Animated.Text>
        </AnimatedTouchable>
      </View>

      <PopupModal
        visible={isFilterVisible}
        accessibilityLabel="상세 필터"
        onClose={onCloseFilter}
        size="fixed"
        fixedHeightRatio={0.7}
        headerAction={
          <TouchableOpacity
            style={styles.resetLink}
            onPress={onResetFilters}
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
              onPress={onApplyFilters}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="필터 적용"
            >
              <Text style={styles.applyButtonText}>
                {resultCount !== undefined
                  ? `여행기 ${resultCount.toLocaleString()}개 보기`
                  : '여행기 보기'}
              </Text>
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
          <View style={[styles.filterSection, styles.filterSectionLine]}>
            <Text style={styles.filterSectionLabel}>지역</Text>
            <View style={styles.optionsRow}>
              {regions.map(region => (
                <FilterOption
                  key={region}
                  label={region}
                  selected={tempRegion === region}
                  onPress={() => onSelectRegion(region)}
                  showCheck
                />
              ))}
            </View>
          </View>

          <View style={[styles.filterSection, styles.filterSectionLine]}>
            <Text style={styles.filterSectionLabel}>여행 기간</Text>
            <View style={styles.optionsRow}>
              {DURATIONS.map(duration => (
                <FilterOption
                  key={duration}
                  label={duration}
                  selected={tempDuration === duration}
                  onPress={() => onSelectDuration(duration)}
                  showCheck
                />
              ))}
            </View>
          </View>

          <View style={[styles.filterSection, styles.filterSectionLine]}>
            <Text style={styles.filterSectionLabel}>여행 스타일</Text>
            <View style={styles.optionsRow}>
              <FilterOption
                label={ALL}
                selected={tempTag === null}
                onPress={() => onSelectTag(null)}
                showCheck
              />
              {TAGS.map(tag => (
                <FilterOption
                  key={tag}
                  label={tag}
                  selected={tempTag === tag}
                  onPress={() => onSelectTag(tag)}
                  showCheck
                />
              ))}
            </View>
          </View>

          {/* 정렬도 조건의 하나라 같은 창에서 고른다. 기준과 순서를 한 줄에서 함께 고른다. */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionLabel}>정렬</Text>
            <View
              style={styles.optionsRow}
              accessibilityRole="radiogroup"
              accessibilityLabel="정렬"
            >
              {SORT_CHOICES.map(choice => (
                <FilterOption
                  key={choice.label}
                  label={choice.label}
                  selected={
                    tempSortBy === choice.sortBy &&
                    tempSortOrder === choice.order
                  }
                  onPress={() => {
                    onSelectSortBy(choice.sortBy);
                    onSelectSortOrder(choice.order);
                  }}
                  showCheck
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </PopupModal>

      <NotificationModal
        visible={isNotificationVisible}
        onClose={onCloseNotification}
        invitations={pendingRequests}
        onAccept={onAccept}
        onReject={onReject}
      />
    </View>
  );
}
