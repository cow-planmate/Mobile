import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { Place } from '../TimelineItem';
import { Day } from '../../contexts/ItineraryContext';
import {
  styles,
  MINUTE_HEIGHT,
  GRID_TOP_OFFSET,
} from '../../screens/ItineraryEditorScreen.styles';
import {
  timeToMinutes,
  minutesToTime,
  resolveConflictsAndSort,
  getDragStops,
  DEFAULT_DAY_START,
  DEFAULT_DAY_END,
} from '../../../../utils/timeUtils';
import { keepWords } from '../../../../utils/keepWords';
import { useTextScale } from '../../../../utils/textScale';
import { findDropSlot } from '../../utils/dropSlot';
import { showTimeOverflowToast } from '../../utils/timeOverflowToast';
import {
  useCoachmarkTarget,
  useCoachmarkTour,
} from '../../coachmark/CoachmarkContext';
import TimeGridBackground from './TimeGridBackground';
import DraggableTimelineItem from './DraggableTimelineItem';
import SeamHandle from './SeamHandle';
import AnimatedPlacementPreview from './AnimatedPlacementPreview';
import DemoTimelineBlock from './DemoTimelineBlock';

const TimelineComponent = React.memo(
  React.forwardRef<
    ScrollView,
    {
      selectedDay: Day;
      onDeletePlace: (placeId: string) => void;
      onUpdatePlaceTimes: (
        placeId: string,
        newStartMinutes: number,
        newEndMinutes: number,
        overflowMinutes?: number,
      ) => void;
      onPressPlace?: (place: Place) => void;
      /** 블록의 ⓘ를 눌렀을 때. 시간표를 그리는 쪽은 열쇠만 넘긴다. */
      onShowBlockDetail?: (place: Place) => void;
      topPadding?: number;
      /** 시트에 가려지는 만큼. 마지막 시간대도 시트 위로 올려 볼 수 있게. */
      bottomPadding?: number;
      pendingPlace?: Omit<Place, 'startTime' | 'endTime'> | null;
      previewStartTime?: string | null;
      previewEndTime?: string | null;
      /** 짧게 누른 장소를 놓는 중인가. 있던 장소는 회색으로 두고 눌러도 열지 않는다. */
      isPlacing?: boolean;
      /** 빈 시간을 눌렀을 때. 그 자리에 바로 담는다. */
      onPlaceAt?: (startTime: string, endTime: string) => void;
      /** 이미 장소가 있는 시간을 눌렀을 때. */
      onPressBusy?: () => void;
      /** 눈금판 자체의 화면 좌표를 재기 위한 ref. 여백·스크롤을 추측하지 않는다 */
      gridRef?: React.RefObject<View | null>;
      /**
       * 지금 얼마나 굴러가 있는지. 장소를 끌 때 가장자리에서 저절로 굴리려면
       * 바깥에서 지금 자리를 알아야 다음 자리를 시킬 수 있다.
       */
      onScrollY?: (offsetY: number) => void;
      /** 블록을 끌 때도 가장자리에서 저절로 굴린다. 시간표와 같은 자를 쓴다. */
      requestAutoScroll?: (pointY: number) => number;
      getScrollY?: () => number;
      /** 끌어놓는 중인가. 시간표의 손가락 스크롤을 멈춘다. */
      isDragging?: boolean;
      onItemDragStart?: () => void;
      onItemDragEnd?: () => void;
    }
  >(
    (
      {
        selectedDay,
        onDeletePlace,
        onUpdatePlaceTimes,
        onPressPlace,
        onShowBlockDetail,
        topPadding = 0,
        bottomPadding = 0,
        pendingPlace,
        previewStartTime,
        previewEndTime,
        isPlacing = false,
        onPlaceAt,
        onPressBusy,
        gridRef,
        onScrollY,
        requestAutoScroll,
        getScrollY,
        isDragging = false,
        onItemDragStart,
        onItemDragEnd,
      },
      ref,
    ) => {
      const isLargeText = useTextScale() > 1;
      // 경계 손잡이를 끄는 동안 두 블록이 같이 변하도록 거리를 나눠 갖는다.
      const seamDelta = useSharedValue(0);
      const seamIds = useSharedValue({ upper: '', lower: '' });
      /** 경계를 옮겨 새 시간을 기다리는 두 블록. 둘 다 받으면 끌린 거리를 비운다. */
      const seamPending = useRef<Set<string>>(new Set());
      const settleSeam = useCallback(
        (placeId: string) => {
          seamPending.current.delete(placeId);
          if (seamPending.current.size === 0) seamDelta.value = 0;
        },
        [seamDelta],
      );
      /** 경계를 끄는 동안 두 블록에 바로 보여 줄 새 경계 시각. */
      const [seamPreview, setSeamPreview] = useState<{
        upperId: string;
        lowerId: string;
        time: string;
      } | null>(null);
      /** 블록을 옮기거나 늘리는 동안, 지금 놓을 시각. */
      const [timePreview, setTimePreview] = useState<{
        placeId: string;
        startTime: string;
        endTime: string;
        isMove: boolean;
      } | null>(null);
      /**
       * 지금 놓으면 될 모습. 밀리는 이웃을 미리 비켜 보인다.
       * 끄는 동안 다른 편집자가 시간을 바꾸면 그 값으로 다시 정리하고, 끌던 장소를 지우면 버린다.
       */
      const activePreview = React.useMemo(() => {
        if (!timePreview || !selectedDay) return null;
        const { placeId, startTime, endTime, isMove } = timePreview;
        if (!selectedDay.places.some(p => p.id === placeId)) return null;
        return {
          placeId,
          isMove,
          // 실제로 놓을 때와 같은 정리를 거쳐야 보이던 자리와 결과가 같다.
          places: resolveConflictsAndSort(
            selectedDay.places.map(p =>
              p.id === placeId ? { ...p, startTime, endTime } : p,
            ),
            placeId,
            timeToMinutes(selectedDay.endTime || DEFAULT_DAY_END),
            timeToMinutes(selectedDay.startTime || DEFAULT_DAY_START),
          ),
        };
      }, [timePreview, selectedDay]);
      const {
        gridHours,
        offsetMinutes,
        maxEndMinutes,
        minStartMinutes,
        endHour,
      } = React.useMemo(() => {
        const startTimeStr = selectedDay?.startTime || DEFAULT_DAY_START;
        const endTimeStr = selectedDay?.endTime || DEFAULT_DAY_END;
        const startMin = timeToMinutes(startTimeStr);
        const minHour = Math.floor(startMin / 60);
        const endMin = timeToMinutes(endTimeStr);
        const maxHour = Math.ceil(endMin / 60);

        const hours = Array.from(
          { length: maxHour - minHour + 1 },
          (_, i) => i + minHour,
        );
        const offset = minHour * 60;
        return {
          gridHours: hours,
          offsetMinutes: offset,
          maxEndMinutes: endMin,

          minStartMinutes: startMin,
          endHour: maxHour,
        };
      }, [selectedDay?.startTime, selectedDay?.endTime]);

      const timelineTarget = useCoachmarkTarget('timeline');

      const tour = useCoachmarkTour();
      const isTourRunning = !!tour?.isRunning;
      const activeTarget = tour?.activeTarget ?? null;

      /**
       * 시간표가 빈 채로 안내를 열면 짚을 블록이 없다. 눈에만 있는 예시 블록을
       * 하나 놓아 시간 조절과 수정·삭제를 그 위에서 보여 준다.
       *
       * 안내가 열려 있는 동안 내내 달려 있다 - 순서를 정할 때 잴 수 있어야
       * 그 두 단계가 목록에 남는다. 다만 제 차례가 오기 전에는 보이지 않는다.
       * 담지도 않은 장소가 이미 놓인 것처럼 보이면 안내가 거짓말이 된다.
       */
      const hasPlaces = !!selectedDay?.places?.length;
      const showDemoBlock = isTourRunning && !hasPlaces;
      const isDemoBlockVisible =
        activeTarget === 'timelineBlock' || activeTarget === 'blockActions';

      /**
       * 예시 블록을 놓을 시각. 안내를 열 때 지금 보고 있는 자리에서 정한다.
       *
       * 하루 시작에 못 박아 두면 시간표를 내려 둔 채로 안내를 열었을 때 화면
       * 밖에 놓인다. 그러면 잴 수 없어 시간 조절·수정 단계가 목록에서 통째로
       * 빠졌다 - 실제로 '5 / 10'이 되어 그 둘을 건너뛰었다.
       *
       * 안내 중에는 시간표를 굴릴 수 없으니 열 때 한 번만 정하면 된다.
       */
      const demoStartRef = useRef<number | null>(null);
      if (!showDemoBlock) {
        demoStartRef.current = null;
      } else if (demoStartRef.current === null) {
        const scrolled =
          offsetMinutes +
          ((getScrollY?.() ?? 0) - GRID_TOP_OFFSET) / MINUTE_HEIGHT;
        // 눈금에 맞춰 올림한다 - 내림하면 날씨 카드 뒤로 반쯤 숨는다.
        const snapped = Math.ceil(scrolled / 15) * 15;
        demoStartRef.current = Math.max(
          minStartMinutes,
          Math.min(snapped, maxEndMinutes - 60),
        );
      }
      const demoStartMinutes = demoStartRef.current;

      const demoPlace = React.useMemo<Place>(
        () => ({
          id: 'coachmark-demo',
          name: '예시 장소',
          type: '관광지',
          categoryId: 0,
          startTime: minutesToTime(demoStartMinutes ?? minStartMinutes),
          endTime: minutesToTime((demoStartMinutes ?? minStartMinutes) + 60),
          address: '',
          imageUrl: '',
          latitude: 0,
          longitude: 0,
        }),
        [demoStartMinutes, minStartMinutes],
      );

      const [draggingPlaceId, setDraggingPlaceId] = useState<string | null>(
        null,
      );
      /**
       * 끝과 시작이 맞닿은 이웃끼리는 경계 손잡이를 하나만 둔다.
       * 각 블록의 위·아래 손잡이는 감추고 이 경계 손잡이가 둘을 함께 움직인다.
       */
      const heldUpperId = seamPreview?.upperId;
      const heldLowerId = seamPreview?.lowerId;
      const seams = React.useMemo(() => {
        // 옮기는 중에는 그 블록을 빼고, 이웃이 비켜난 자리로 본다.
        const places = activePreview?.isMove
          ? activePreview.places.filter(p => p.id !== activePreview.placeId)
          : selectedDay?.places ?? [];
        const sorted = [...places].sort(
          (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
        );
        const out: {
          upper: Place;
          lower: Place;
          boundary: number;
        }[] = [];
        for (let i = 0; i < sorted.length - 1; i++) {
          const upper = sorted[i];
          const lower = sorted[i + 1];
          const boundary = timeToMinutes(upper.endTime);
          // 다른 편집자가 민 시간은 장소마다 따로 도착해 잠깐 어긋난다. 끄는 경계는 남겨 둔다.
          const isHeld = upper.id === heldUpperId && lower.id === heldLowerId;
          if (isHeld || boundary === timeToMinutes(lower.startTime)) {
            out.push({ upper, lower, boundary });
          }
        }
        return out;
      }, [selectedDay?.places, activePreview, heldUpperId, heldLowerId]);
      /** 장소마다, 이웃들이 하루 시작과 끝을 넘어 밀리지 않게 멈출 곳. */
      const dragStops = React.useMemo(() => {
        const places = selectedDay?.places ?? [];
        return new Map(
          places.map(p => [
            p.id,
            getDragStops(places, p.id, minStartMinutes, maxEndMinutes),
          ]),
        );
      }, [selectedDay?.places, minStartMinutes, maxEndMinutes]);
      /** 지금 놓으면 밀려나는 이웃들. 새 시각을 담는다. */
      const pushedPlaces = React.useMemo(() => {
        const out = new Map<string, Place>();
        if (!activePreview) return out;
        const current = new Map(selectedDay?.places.map(p => [p.id, p]));
        activePreview.places.forEach(p => {
          const before = current.get(p.id);
          if (
            before &&
            p.id !== activePreview.placeId &&
            (before.startTime !== p.startTime || before.endTime !== p.endTime)
          ) {
            out.set(p.id, p);
          }
        });
        return out;
      }, [selectedDay?.places, activePreview]);
      const seamBelow = new Set(seams.map(s => s.upper.id));
      const seamAbove = new Set(seams.map(s => s.lower.id));

      /**
       * 경계를 옮긴다. 두 번에 나눠 보내되, 줄어드는 쪽을 먼저 바꿔 중간에
       * 두 블록이 겹치지 않게 한다. 겹치면 충돌 정리가 이웃을 밀어 버린다.
       */
      const moveSeam = useCallback(
        (upper: Place, lower: Place, boundary: number, next: number) => {
          const upperStart = timeToMinutes(upper.startTime);
          const lowerEnd = timeToMinutes(lower.endTime);
          seamPending.current = new Set([upper.id, lower.id]);
          // 반영이 안 되는 경우에도 끌린 채로 남지 않게 한다.
          setTimeout(() => {
            if (seamPending.current.size === 0) return;
            seamPending.current.clear();
            seamDelta.value = withTiming(0, { duration: 200 });
          }, 800);
          if (next > boundary) {
            onUpdatePlaceTimes(lower.id, next, lowerEnd);
            onUpdatePlaceTimes(upper.id, upperStart, next);
          } else {
            onUpdatePlaceTimes(upper.id, upperStart, next);
            onUpdatePlaceTimes(lower.id, next, lowerEnd);
          }
        },
        [onUpdatePlaceTimes, seamDelta],
      );

      const isItemDragging = draggingPlaceId !== null;

      // 사용법을 보며 블록을 끄는 동안에는 시범이 멈추도록 알린다.
      const isBlockMoving = isTourRunning && (isItemDragging || !!seamPreview);
      const setBlockMoving = tour?.setBlockMoving;
      useEffect(() => {
        setBlockMoving?.(isBlockMoving);
      }, [setBlockMoving, isBlockMoving]);

      const handleItemDragStart = useCallback(
        (placeId?: string) => {
          setDraggingPlaceId(placeId || 'active');
          onItemDragStart?.();
        },
        [onItemDragStart],
      );
      const handleItemDragEnd = useCallback(() => {
        setDraggingPlaceId(null);
        onItemDragEnd?.();
      }, [onItemDragEnd]);

      // 끄는 동안 다른 편집자가 그 장소를 지우거나 경계를 떼어 놓으면 손잡이가 사라져
      // 끝났다는 알림이 오지 않는다. 시간표가 잠긴 채 남지 않게 여기서 끝낸다.
      const isHeldGone =
        (draggingPlaceId !== null &&
          !selectedDay?.places.some(p => p.id === draggingPlaceId)) ||
        (seamPreview !== null &&
          !seams.some(
            s =>
              s.upper.id === seamPreview.upperId &&
              s.lower.id === seamPreview.lowerId &&
              s.upper.endTime === s.lower.startTime,
          ));
      useEffect(() => {
        if (!isHeldGone) return;
        const timer = setTimeout(() => {
          // 놓은 뒤라면 두 블록이 새 시간을 받으며 스스로 정리한다.
          if (seamPending.current.size > 0) return;
          seamDelta.value = 0;
          setSeamPreview(null);
          setTimePreview(null);
          handleItemDragEnd();
        }, 500);
        return () => clearTimeout(timer);
      }, [isHeldGone, seamDelta, handleItemDragEnd]);

      // 놓는 동안 있던 장소는 회색으로 둔다. 목록에서 꾹 눌러 끌 때도 같고,
      // 놓는 순간 풀려 새로 들어간 장소까지 회색으로 보이지 않는다.
      const isMuted = isPlacing || (isDragging && !!pendingPlace);

      return (
        <View style={styles.tabContentContainer}>
          {/* 안내가 '여기에 놓으라'고 밝힐 자리. 날씨 카드가 떠 있는 만큼은
              빼고 잡는다 - 장소를 놓을 수 있는 곳이 아니라 밝혀 봐야 헷갈린다. */}
          <View
            ref={timelineTarget}
            pointerEvents="none"
            style={[styles.timelineDropArea, { top: topPadding }]}
          />
          <ScrollView
            ref={ref}
            scrollEnabled={!isItemDragging && !isDragging}
            onScroll={e => onScrollY?.(e.nativeEvent.contentOffset.y)}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.timelineContentContainer,
              { paddingTop: topPadding, paddingBottom: bottomPadding },
            ]}
          >
            <Pressable
              // 빈 곳을 눌러 자리를 고르는 바탕이라 버튼으로 읽히지 않게 한다.
              accessible={false}
              onPress={evt => {
                if (!isPlacing || isDragging) return;
                const clickY = evt.nativeEvent.locationY;
                const minutes =
                  (clickY - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes;
                const busy = (selectedDay?.places ?? []).map(place => ({
                  start: timeToMinutes(place.startTime),
                  end: timeToMinutes(place.endTime),
                }));
                if (busy.some(b => minutes >= b.start && minutes < b.end)) {
                  onPressBusy?.();
                  return;
                }
                const snappedMinutes = Math.floor(minutes / 15) * 15;
                // 끌어서 놓을 때와 같은 규칙으로, 빈 시간이 짧으면 그만큼만 잡는다.
                const slot = findDropSlot(
                  snappedMinutes,
                  60,
                  busy,
                  { min: minStartMinutes, max: maxEndMinutes },
                );
                if (!slot) {
                  onPressBusy?.();
                  return;
                }
                onPlaceAt?.(minutesToTime(slot.start), minutesToTime(slot.end));
              }}
            >
              <View
                ref={gridRef}
                style={styles.timelineWrapper}
                pointerEvents="box-none"
              >
                <TimeGridBackground hours={gridHours} endHour={endHour} />
                {/* 빈 날에는 놓을 곳을 먼저 알려 준다. 끌어오는 중이거나 안내 중에는 가린다. */}
                {!hasPlaces &&
                  !pendingPlace &&
                  !isDragging &&
                  !showDemoBlock && (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.emptyDaySlot,
                        {
                          top:
                            GRID_TOP_OFFSET +
                            (minStartMinutes - offsetMinutes) * MINUTE_HEIGHT,
                          height: 60 * MINUTE_HEIGHT,
                        },
                      ]}
                    >
                      <Text
                        style={styles.emptyDayTitle}
                        accessibilityLabel="장소를 누르거나 꾹 눌러 끌어 보세요"
                      >
                        {isLargeText
                          ? keepWords('장소를 누르거나 꾹 눌러 끌어 보세요')
                          : '장소를 누르거나 꾹 눌러 끌어 보세요'}
                      </Text>
                      <Text style={styles.emptyDayHint}>
                        한 곳당 기본 1시간, 15분 단위로 맞춰져요
                      </Text>
                    </View>
                  )}
                {showDemoBlock && (
                  <DemoTimelineBlock
                    place={demoPlace}
                    offsetMinutes={offsetMinutes}
                    visible={isDemoBlockVisible}
                    onEditPlace={
                      onPressPlace ? () => onPressPlace(demoPlace) : undefined
                    }
                    onShowDetail={
                      onShowBlockDetail
                        ? () => onShowBlockDetail(demoPlace)
                        : undefined
                    }
                  />
                )}
                {selectedDay?.places.map((place, placeIndex) => {
                  const pushed = pushedPlaces.get(place.id);
                  const placed =
                    activePreview?.placeId === place.id
                      ? activePreview.places.find(p => p.id === place.id)
                      : undefined;
                  return (
                    <DraggableTimelineItem
                      key={place.id}
                      place={place}
                      isTourAnchor={placeIndex === 0}
                      isTourRunning={isTourRunning}
                      offsetMinutes={offsetMinutes}
                      maxEndMinutes={maxEndMinutes}
                      minStartMinutes={minStartMinutes}
                      dragStops={dragStops.get(place.id)}
                      onDelete={onDeletePlace}
                      onEditPlace={onPressPlace}
                      onDragEnd={onUpdatePlaceTimes}
                      onPress={onPressPlace}
                      onShowDetail={onShowBlockDetail}
                      onOverflow={showTimeOverflowToast}
                      scrollRef={ref as React.RefObject<ScrollView | null>}
                      requestAutoScroll={requestAutoScroll}
                      getScrollY={getScrollY}
                      onItemDragStart={handleItemDragStart}
                      onItemDragEnd={handleItemDragEnd}
                      disabled={
                        isDragging ||
                        (isItemDragging && draggingPlaceId !== place.id)
                      }
                      hideTopHandle={seamAbove.has(place.id)}
                      hideBottomHandle={seamBelow.has(place.id)}
                      seamDelta={seamDelta}
                      seamIds={seamIds}
                      seamPending={seamPending}
                      onSeamSettled={settleSeam}
                      seamStartTime={
                        seamPreview?.lowerId === place.id
                          ? seamPreview.time
                          : undefined
                      }
                      seamEndTime={
                        seamPreview?.upperId === place.id
                          ? seamPreview.time
                          : undefined
                      }
                      pushedStartTime={pushed?.startTime}
                      pushedEndTime={pushed?.endTime}
                      placedStartTime={placed?.startTime}
                      placedEndTime={placed?.endTime}
                      onTimePreview={setTimePreview}
                      isMuted={isMuted}
                    />
                  );
                })}
                {/* 옮기는 동안과 밀려난 블록의 경계 손잡이는 자리가 맞지 않아 감춘다. */}
                {/* 끄는 블록의 바뀔 시각과 어긋난 경계도 빈 곳에 떠 보이므로 감춘다. */}
                {seams
                  .filter(
                    ({ upper, lower, boundary }) =>
                      !isMuted &&
                      !activePreview?.isMove &&
                      !activePreview?.places.some(
                        p =>
                          p.id === activePreview.placeId &&
                          ((p.id === upper.id &&
                            timeToMinutes(p.endTime) !== boundary) ||
                            (p.id === lower.id &&
                              timeToMinutes(p.startTime) !== boundary)),
                      ) &&
                      !pushedPlaces.has(upper.id) &&
                      !pushedPlaces.has(lower.id),
                  )
                  .map(({ upper, lower, boundary }) => (
                    <SeamHandle
                      key={`${upper.id}-${lower.id}`}
                      upperId={upper.id}
                      lowerId={lower.id}
                      seamDelta={seamDelta}
                      seamIds={seamIds}
                      boundaryMinutes={boundary}
                      upperStartMinutes={timeToMinutes(upper.startTime)}
                      lowerEndMinutes={timeToMinutes(lower.endTime)}
                      offsetMinutes={offsetMinutes}
                      disabled={
                        isDragging ||
                        (isItemDragging && draggingPlaceId !== lower.id)
                      }
                      isActive={
                        seamPreview?.upperId === upper.id &&
                        seamPreview.lowerId === lower.id
                      }
                      onPreview={minutes =>
                        setSeamPreview(
                          minutes === null
                            ? null
                            : {
                                upperId: upper.id,
                                lowerId: lower.id,
                                time: minutesToTime(minutes),
                              },
                        )
                      }
                      onMove={next => moveSeam(upper, lower, boundary, next)}
                      onDragStart={() => handleItemDragStart(lower.id)}
                      onDragEnd={handleItemDragEnd}
                    />
                  ))}

                <AnimatedPlacementPreview
                  pendingPlace={pendingPlace}
                  previewStartTime={previewStartTime}
                  previewEndTime={previewEndTime}
                  offsetMinutes={offsetMinutes}
                />
              </View>
            </Pressable>
          </ScrollView>
        </View>
      );
    },
  ),
);

export default TimelineComponent;
