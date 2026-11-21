import React, { ComponentProps } from 'react';
import {
  View,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Text,
  LayoutChangeEvent,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import SlidersHorizontal from 'lucide-react-native/dist/esm/icons/sliders-horizontal';
import ChevronDown from 'lucide-react-native/dist/esm/icons/chevron-down';
import Check from 'lucide-react-native/dist/esm/icons/check';
import X from 'lucide-react-native/dist/esm/icons/x';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import { Header, NotificationModal } from '../../../components/common';
import SheetModal from '../../../components/common/SheetModal';
import { SearchField } from '../../../components/ui';
import TravelFeedList, { TravelFeedItem } from '../components/TravelFeedList';
import { orderLabelsFor } from '../services/communityApi';
import {
  ALL,
  DURATIONS,
  SORT_OPTIONS,
  TAGS,
  quickSortLabel,
} from '../constants/travelFeed';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { styles } from './TravelFeedScreen.styles';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

type AnimatedStyle = ReturnType<typeof useAnimatedStyle>;
type SortOrder = 'asc' | 'desc';

/** 목록 위에 늘어놓는 걸어 둔 조건. ×를 누르면 그 조건만 푼다. */
export interface AppliedChip {
  key: string;
  label: string;
  clear: () => void;
}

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
  totalCount?: number;
  appliedChips: AppliedChip[];
  sortLabel: string;
  onOpenSort: () => void;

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

  isSortVisible: boolean;
  onCloseSort: () => void;
  tempSortBy: string;
  onSelectSortBy: (sortBy: string) => void;
  tempSortOrder: SortOrder;
  onSelectSortOrder: (order: SortOrder) => void;
  onApplySort: () => void;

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
  totalCount,
  appliedChips,
  sortLabel,
  onOpenSort,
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
  isSortVisible,
  onCloseSort,
  tempSortBy,
  onSelectSortBy,
  tempSortOrder,
  onSelectSortOrder,
  onApplySort,
  isNotificationVisible,
  onCloseNotification,
  onAccept,
  onReject,
}: TravelFeedScreenViewProps) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={tokens.colors.white} />
      <Header
        nickname={nickname}
        email={email}
        pendingRequestsCount={pendingRequests.length}
        onNotificationPress={onNotificationPress}
        onNavigateProfile={onNavigateProfile}
      />

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <SearchField
            value={searchQuery}
            onChangeText={onChangeSearchQuery}
            placeholder="제목, 지역, 작성자로 검색"
            accessibilityLabel="여행기 검색"
            returnKeyType="search"
          />
          <TouchableOpacity
            style={styles.iconButton}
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
            onPress={onOpenSort}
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

        <View style={styles.band} />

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
          <Plus size={20} color={tokens.colors.white} />
          {/* 접힐 때 글자 너비까지 0으로 줄여야 +가 한가운데에 온다 */}
          <Animated.Text
            style={[styles.createButtonText, createLabelStyle]}
            numberOfLines={1}
            onLayout={onCreateLabelLayout}
          >
            여행기 쓰기
          </Animated.Text>
        </AnimatedTouchable>
      </View>

      <SheetModal
        visible={isFilterVisible}
        title="상세 필터"
        onClose={onCloseFilter}
        maxHeightRatio={0.8}
        headerAction={
          <TouchableOpacity
            style={styles.resetLink}
            onPress={onResetFilters}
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
            onPress={onApplyFilters}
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
                  onPress={() => onSelectRegion(region)}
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
                  onPress={() => onSelectDuration(duration)}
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
                onPress={() => onSelectTag(null)}
              />
              {TAGS.map(tag => (
                <FilterOption
                  key={tag}
                  label={tag}
                  selected={tempTag === tag}
                  onPress={() => onSelectTag(tag)}
                />
              ))}
            </View>
          </View>

        </ScrollView>
      </SheetModal>

      {/* 정렬 기준 넷과 순서. 상세 필터에서 옮겨 와 목록 위 단추 하나로 연다. */}
      <SheetModal
        visible={isSortVisible}
        title="정렬"
        onClose={onCloseSort}
        footer={
          <TouchableOpacity
            style={styles.applyButton}
            onPress={onApplySort}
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
                onPress={() => onSelectSortBy(option)}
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
                onPress={() => onSelectSortOrder(order)}
              />
            ))}
          </View>
        </View>
      </SheetModal>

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
