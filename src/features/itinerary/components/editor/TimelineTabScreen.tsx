import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Text, View } from 'react-native';
import Touch from '../../../../components/ui/Touch';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import WeatherHeader from '../weather/WeatherHeader';
import { styles } from '../../screens/ItineraryEditorScreen.styles';
import { useScreenReaderOn } from '../../../../hooks/useScreenReaderOn';
import { normalize } from '../../../../utils/normalize';
import { keepWords } from '../../../../utils/keepWords';
import { formatDateLocal } from '../../../../utils/timeUtils';
import OfflineBand from './OfflineBand';
import PlaceTimeModal from './PlaceTimeModal';
import TimelineComponent from './TimelineComponent';
import { EditorStateContext } from './EditorStateContext';
import { WEATHER_BAND_HEIGHT } from './editorConstants';
import {
  DAY_SWITCH_DURATION,
  DAY_SWITCH_SHIFT,
  getDaySwitchDirection,
} from './daySwitch';

const TimelineTabScreen = React.memo(() => {
  const state = useContext(EditorStateContext);

  // 일차를 넘기면 시간표가 넘어간 방향에서 살짝 밀려 들어오며 나타난다.
  // 날씨 띠는 같이 밀리면 가장자리가 흔들려 보여 나타나기만 한다.
  const dayNumber = state?.selectedDay?.dayNumber;
  const shownDay = useRef(dayNumber);
  const enter = useSharedValue(1);
  const direction = useSharedValue(0);
  useLayoutEffect(() => {
    const next = getDaySwitchDirection(shownDay.current, dayNumber);
    shownDay.current = dayNumber;
    if (next === 0) return;
    direction.value = next;
    enter.value = 0;
    enter.value = withTiming(1, {
      duration: DAY_SWITCH_DURATION,
      easing: Easing.out(Easing.cubic),
    });
  }, [dayNumber, direction, enter]);
  const motionStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateX: (1 - enter.value) * direction.value * DAY_SWITCH_SHIFT },
    ],
  }));
  const bandStyle = useAnimatedStyle(() => ({ opacity: enter.value }));

  const isScreenReaderOn = useScreenReaderOn();

  // 이미 장소가 있는 시간을 눌렀다는 안내. 다른 장소를 고르거나 다시 끌면 지운다.
  const [isBusyPressed, setBusyPressed] = useState(false);
  const showBusyNotice = useCallback(() => setBusyPressed(true), []);
  const waitingPlace = state?.pendingPlace;
  const isStateDragging = state?.isDragging;
  useEffect(() => {
    setBusyPressed(false);
  }, [waitingPlace, isStateDragging, dayNumber]);

  if (!state) return null;
  const {
    timelineScrollRef,
    selectedDay,
    handleDeletePlace,
    handleUpdatePlaceTimes,
    onOpenDetail,
    onShowPlaceDetail,
    weatherMap,
    connectionNotice,
    pendingPlace,
    previewStartTime,
    previewEndTime,
    onCancelPlacement,
    onPlaceAt,
    isDragging,
    isCardDragging,
    gridRef,
    onTimelineScrollY,
    requestAutoScroll,
    getTimelineScrollY,
    sheetInset,
    onItemDragStart,
    onItemDragEnd,
  } = state;

  const localDateStr = selectedDay ? formatDateLocal(selectedDay.date) : '';
  const currentWeather = selectedDay ? weatherMap[localDateStr] : undefined;
  const topBandHeight =
    connectionNotice || (selectedDay && currentWeather)
      ? WEATHER_BAND_HEIGHT
      : 0;
  // 목록에서 꾹 눌러 끄는 동안에는 띄우지 않는다. 띠가 끼어들며 시간표가 밀려
  // 놓이는 자리가 어긋난다. 기다리던 카드를 끌 때는 이미 떠 있던 띠를 그대로 둔다.
  const isPlacing = !!pendingPlace && (!isDragging || isCardDragging);
  // 화면 읽기로는 시간표의 빈 곳을 짚을 수 없어, 넣을 시간을 목록에서 고르게 한다.
  const showPlacementBand = isPlacing && !isScreenReaderOn;

  return (
    <View style={styles.timelineStage}>
      <View pointerEvents="none" style={styles.timelineSceneBackdrop} />
      {connectionNotice && (
        <View pointerEvents="none" style={styles.timelineWeatherOverlay}>
          <OfflineBand notice={connectionNotice} />
        </View>
      )}
      {!connectionNotice && selectedDay && currentWeather && (
        <Animated.View
          pointerEvents="none"
          style={[styles.timelineWeatherOverlay, bandStyle]}
        >
          <WeatherHeader
            dayNumber={selectedDay.dayNumber}
            weather={currentWeather}
            appearance="band"
          />
        </Animated.View>
      )}
      {!topBandHeight && !showPlacementBand && (
        <View
          testID="day-tabs-gap"
          pointerEvents="none"
          style={styles.dayTabsGap}
        />
      )}
      {showPlacementBand && (
        <View
          style={[
            styles.pendingPlaceBannerSlot,
            { paddingTop: topBandHeight || normalize(8) },
          ]}
        >
          <View style={styles.pendingPlaceBanner}>
            <Text
              style={styles.pendingPlaceBannerText}
              accessibilityLabel={
                isBusyPressed
                  ? '이미 장소가 있어요. 빈 시간에 놓아 주세요'
                  : `'${pendingPlace.name}' 넣을 시간에 끌어다 놓아 주세요`
              }
            >
              {isBusyPressed ? (
                keepWords('이미 장소가 있어요. 빈 시간에 놓아 주세요')
              ) : (
                <>
                  '{pendingPlace.name}' {keepWords('넣을 시간에 끌어다 놓아 주세요')}
                </>
              )}
            </Text>
            <Touch
              accessibilityRole="button"
              accessibilityLabel="장소 놓기 취소"
              onPress={onCancelPlacement}
              style={styles.pendingPlaceBannerCancelButton}
            >
              <Text style={styles.pendingPlaceBannerCancelText}>취소</Text>
            </Touch>
          </View>
        </View>
      )}
      <Animated.View style={[styles.timelineMotion, motionStyle]}>
        <TimelineComponent
          ref={timelineScrollRef}
          selectedDay={selectedDay}
          onDeletePlace={handleDeletePlace}
          onUpdatePlaceTimes={handleUpdatePlaceTimes}
          onPressPlace={onOpenDetail}
          onShowBlockDetail={
            onShowPlaceDetail
              ? place =>
                  onShowPlaceDetail({
                    contentId: place.placeRefId ? String(place.placeRefId) : '',
                    name: place.name,
                    address: place.address,
                  })
              : undefined
          }
          // 안내 띠가 있으면 시간표가 이미 띠들 아래에서 시작한다.
          topPadding={showPlacementBand ? 0 : topBandHeight}
          bottomPadding={sheetInset}
          pendingPlace={pendingPlace}
          previewStartTime={previewStartTime}
          previewEndTime={previewEndTime}
          isPlacing={showPlacementBand}
          onPlaceAt={(startTime, endTime) =>
            onPlaceAt?.(pendingPlace, startTime, endTime)
          }
          onPressBusy={showBusyNotice}
          isDragging={isDragging}
          gridRef={gridRef}
          onScrollY={onTimelineScrollY}
          requestAutoScroll={requestAutoScroll}
          getScrollY={getTimelineScrollY}
          onItemDragStart={onItemDragStart}
          onItemDragEnd={onItemDragEnd}
        />
      </Animated.View>
      {selectedDay && (
        <PlaceTimeModal
          visible={isPlacing && isScreenReaderOn}
          place={pendingPlace}
          day={selectedDay}
          onSelect={(startTime, endTime) =>
            onPlaceAt?.(pendingPlace, startTime, endTime)
          }
          onClose={() => onCancelPlacement?.()}
        />
      )}
    </View>
  );
});

export default TimelineTabScreen;
