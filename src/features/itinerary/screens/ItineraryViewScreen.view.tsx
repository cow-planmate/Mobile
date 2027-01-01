import React, { useCallback, useMemo, useRef, useState } from 'react';
import LinearGradient from 'react-native-linear-gradient';
import { View, Text, ScrollView, Modal } from 'react-native';
import Touch from '../../../components/ui/Touch';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import MapOutlineIcon from 'lucide-react-native/dist/esm/icons/map';
import ListChecks from 'lucide-react-native/dist/esm/icons/list-checks';
import Share2 from 'lucide-react-native/dist/esm/icons/share-2';
import PlanMapModal from '../components/PlanMapModal';
import ChecklistSheet from '../components/checklist/ChecklistSheet';
import { ShareModal } from '../../../components/common';
import { Bone, EmptyState } from '../../../components/ui';
import ItineraryViewSkeleton from '../components/ItineraryViewSkeleton';
import PlanScheduleList from '../components/PlanScheduleList';
import ToolbarIconButton from '../components/editor/ToolbarIconButton';
import PlaceDetailSheet, {
  type PlaceDetailTarget,
} from '../components/PlaceDetailSheet';
import { Day } from '../contexts/ItineraryContext';
import { SimpleWeatherInfo } from '../../../api/trips';
import {
  formatDateLocal,
  formatShortMonthDayWeekday,
} from '../../../utils/timeUtils';
import WeatherHeader from '../components/weather/WeatherHeader';
import { buildNaverMapUrl } from '../../../utils/naverMapLink';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { styles, COLORS } from './ItineraryViewScreen.styles';

const formatDate = formatShortMonthDayWeekday;

export interface ItineraryViewScreenViewProps {
  days: Day[];
  selectedDayIndex: number;
  setSelectedDayIndex: (idx: number) => void;
  isMapVisible: boolean;
  setMapVisible: (visible: boolean) => void;
  isShareModalVisible: boolean;
  setShareModalVisible: (visible: boolean) => void;
  isChecklistVisible: boolean;
  setChecklistVisible: (visible: boolean) => void;

  isPlanOwner: boolean;
  scrollRef: React.RefObject<ScrollView | null>;
  goBack: () => void;
  handleEdit: () => void;
  /** 비어 있는 날에서 그 날짜의 편집 화면으로 간다. */
  onAddToEmptyDay: () => void;
  planId?: string;
  weatherMap: Record<string, SimpleWeatherInfo>;
  tripName: string;
  destination?: string;

  isWeatherLoading: boolean;
  /** 일정은 준비됐지만 날씨를 잠깐 더 기다리는 동안 로딩을 유지한다. */
  isWaitingWeather: boolean;
  loadError: boolean;
  onRetryLoad: () => void;
}

export default function ItineraryViewScreenView({
  days,
  selectedDayIndex,
  setSelectedDayIndex,
  isMapVisible,
  setMapVisible,
  isShareModalVisible,
  setShareModalVisible,
  isChecklistVisible,
  setChecklistVisible,
  isPlanOwner,
  scrollRef,
  goBack,
  handleEdit,
  onAddToEmptyDay,
  planId,
  weatherMap,
  tripName,
  isWaitingWeather,
  loadError,
  onRetryLoad,
}: ItineraryViewScreenViewProps) {
  const selectedDay = days[selectedDayIndex];
  const [placeDetail, setPlaceDetail] = useState<PlaceDetailTarget | null>(
    null,
  );
  const [dayScrollContentWidth, setDayScrollContentWidth] = useState(0);
  const [dayScrollLayoutWidth, setDayScrollLayoutWidth] = useState(0);
  const [dayScrollX, setDayScrollX] = useState(0);
  const dayTabsScrollRef = useRef<ScrollView>(null);
  const dayTabLayoutsRef = useRef<
    Record<number, { x: number; width: number }>
  >({});
  const isDayScrollable = dayScrollContentWidth > dayScrollLayoutWidth;
  const showLeftFade = isDayScrollable && dayScrollX > 5;
  const showRightFade =
    isDayScrollable &&
    dayScrollX < dayScrollContentWidth - dayScrollLayoutWidth - 5;
  const handleDaySelect = useCallback(
    (index: number) => {
      setSelectedDayIndex(index);

      const layout = dayTabLayoutsRef.current[index];
      if (!layout || dayScrollLayoutWidth <= 0) return;

      const edgePadding = 8;
      const visibleStart = dayScrollX;
      const visibleEnd = visibleStart + dayScrollLayoutWidth;
      let nextX = dayScrollX;

      if (layout.x < visibleStart + edgePadding) {
        nextX = layout.x - edgePadding;
      } else if (layout.x + layout.width > visibleEnd - edgePadding) {
        nextX = layout.x + layout.width - dayScrollLayoutWidth + edgePadding;
      }

      const maxScrollX = Math.max(
        0,
        dayScrollContentWidth - dayScrollLayoutWidth,
      );
      nextX = Math.max(0, Math.min(nextX, maxScrollX));

      if (Math.abs(nextX - dayScrollX) > 1) {
        dayTabsScrollRef.current?.scrollTo({ x: nextX, animated: true });
      }
    },
    [
      dayScrollContentWidth,
      dayScrollLayoutWidth,
      dayScrollX,
      setSelectedDayIndex,
    ],
  );
  const screenInsets = useScreenInsets(true);
  const mapPlaces = useMemo(
    () =>
      selectedDay?.places.map(place => ({
        id: place.id,
        name: place.name,
        address: place.address,
        latitude: place.latitude,
        longitude: place.longitude,
        placeRefId: place.placeRefId,
        place_url: place.place_url,
      })) ?? [],
    [selectedDay],
  );
  const backButton = (
    <Touch
      style={styles.toolbarBackButton}
      onPress={goBack}
      accessibilityRole="button"
      accessibilityLabel="뒤로 가기"
    >
      <ChevronLeft size={24} color={COLORS.text} />
    </Touch>
  );

  return (
    <View style={[styles.container, screenInsets]}>
      {/* 편집 화면과 같은 머리줄. 위 줄은 뒤로 가기, 일정 이름, 편집이고 아래 줄은
          도구다. 편집은 편집 화면의 완료와 같은 자리·모양의 버튼이다. */}
      <View style={styles.topToolbar}>
        <View style={styles.toolbarTitleRow}>
          {backButton}
          <View style={styles.toolbarLeftGroup}>
            <View style={styles.toolbarTitleButton}>
              <Text style={styles.toolbarTitleText} numberOfLines={1}>
                {tripName}
              </Text>
            </View>
          </View>
          <Touch
            style={styles.editButton}
            onPress={handleEdit}
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            accessibilityRole="button"
            accessibilityLabel="일정 편집"
          >
            <Text style={styles.editButtonText}>편집</Text>
          </Touch>
        </View>

        <View style={styles.toolbarToolsRow}>
          <ToolbarIconButton
            onPress={() => setMapVisible(!isMapVisible)}
            label="여행 동선"
            caption="동선"
          >
            <MapOutlineIcon color="#4B5563" size={20} strokeWidth={1.75} />
          </ToolbarIconButton>
          <ToolbarIconButton
            onPress={() => setChecklistVisible(true)}
            label="체크리스트"
            caption="준비물"
          >
            <ListChecks size={20} color="#4B5563" strokeWidth={1.75} />
          </ToolbarIconButton>
          <ToolbarIconButton
            onPress={() => setShareModalVisible(true)}
            label="공유 및 초대"
            caption="공유"
          >
            <Share2 color="#4B5563" size={20} strokeWidth={1.75} />
          </ToolbarIconButton>
        </View>
      </View>

      <View style={styles.dayTabsWrapper}>
        <ScrollView
          ref={dayTabsScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayTabsContainer}
          style={styles.dayTabsScroll}
          onContentSizeChange={w => setDayScrollContentWidth(w)}
          onLayout={e => setDayScrollLayoutWidth(e.nativeEvent.layout.width)}
          onScroll={e => setDayScrollX(e.nativeEvent.contentOffset.x)}
          scrollEventThrottle={16}
        >
          {days.map((day, index) => {
            const isSelected = selectedDayIndex === index;
            return (
              <Touch
                key={index}
                style={[
                  styles.dayTab,
                  isSelected && styles.dayTabSelected,
                  !isSelected && styles.dayTabUnselected,
                ]}
                onPress={() => handleDaySelect(index)}
                hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                onLayout={event => {
                  const { x, width } = event.nativeEvent.layout;
                  dayTabLayoutsRef.current[index] = { x, width };
                }}
                accessibilityRole="button"
                accessibilityLabel={`${day.dayNumber}일차 ${formatDate(
                  day.date,
                )}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.dayTabDayNumber,
                    isSelected && styles.dayTabDayNumberSelected,
                  ]}
                >
                  {day.dayNumber}일차
                </Text>
                <Text
                  style={[
                    styles.dayTabDateInline,
                    isSelected && styles.dayTabDateInlineSelected,
                  ]}
                >
                  {formatDate(day.date)}
                </Text>
              </Touch>
            );
          })}
        </ScrollView>

        {showLeftFade && (
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.dayTabsFadeOverlay, styles.dayTabsFadeOverlayLeft]}
            pointerEvents="none"
          />
        )}

        {showRightFade && (
          <LinearGradient
            colors={['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0.95)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.dayTabsFadeOverlay, styles.dayTabsFadeOverlayRight]}
            pointerEvents="none"
          />
        )}
      </View>

      <PlanMapModal
        visible={isMapVisible}
        onClose={() => setMapVisible(false)}
        places={mapPlaces}
        dayLabel={selectedDay ? `${selectedDay.dayNumber}일차` : undefined}
        dateLabel={selectedDay ? formatDate(selectedDay.date) : undefined}
        onPrevDay={
          selectedDayIndex > 0
            ? () => handleDaySelect(selectedDayIndex - 1)
            : undefined
        }
        onNextDay={
          selectedDayIndex < days.length - 1
            ? () => handleDaySelect(selectedDayIndex + 1)
            : undefined
        }
      />

      <View style={styles.flex1}>
        {selectedDay && (
          <View style={styles.flex1}>
            <View style={styles.timelineStage}>
              {weatherMap[formatDateLocal(selectedDay.date)] && (
                <WeatherHeader
                  dayNumber={selectedDay.dayNumber}
                  weather={weatherMap[formatDateLocal(selectedDay.date)]}
                  appearance="band"
                />
              )}
              <ScrollView
                ref={scrollRef}
                contentContainerStyle={styles.timelineContentContainer}
              >
                <PlanScheduleList
                  places={selectedDay.places}
                  onAddPlace={onAddToEmptyDay}
                  onShowDetail={place => {
                    if (!place.placeRefId) return;
                    setPlaceDetail({
                      contentId: place.placeRefId,
                      name: place.name,
                      address: place.address,
                      mapUrl: buildNaverMapUrl({
                        name: place.name,
                        address: place.address,
                      }),
                    });
                  }}
                />
              </ScrollView>
            </View>
          </View>
        )}
      </View>

      <ShareModal
        visible={isShareModalVisible}
        onClose={() => setShareModalVisible(false)}
        planId={planId ?? ''}
        isOwner={isPlanOwner}
      />

      {isChecklistVisible && (
        <ChecklistSheet
          visible
          onClose={() => setChecklistVisible(false)}
          planId={planId}
          canManage={false}
        />
      )}
      <PlaceDetailSheet
        visible={!!placeDetail}
        contentId={placeDetail?.contentId ?? null}
        fallbackName={placeDetail?.name}
        fallbackAddress={placeDetail?.address}
        mapUrl={placeDetail?.mapUrl}
        onClose={() => setPlaceDetail(null)}
      />
      {/* 로딩이 끝나지 않으면 이 모달이 화면 전체를 덮는다 —
          안드로이드 뒤로가기로 빠져나갈 수 있어야 갇히지 않는다 */}
      <Modal
        visible={days.length === 0 || isWaitingWeather}
        transparent={false}
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={goBack}
      >
        <View style={[styles.loadingContainer, screenInsets]}>
          <View style={styles.topToolbar}>
            <View style={styles.toolbarTitleRow}>
              {backButton}
              {!loadError && <Bone width={88} height={20} />}
            </View>
          </View>
          {loadError ? (
            <EmptyState
              plain
              title="일정을 불러오지 못했어요"
              description="인터넷 연결을 확인하고 다시 시도해 주세요."
              actionLabel="다시 시도"
              onAction={onRetryLoad}
              style={styles.loadError}
            />
          ) : (
            <ItineraryViewSkeleton />
          )}
        </View>
      </Modal>
    </View>
  );
}
