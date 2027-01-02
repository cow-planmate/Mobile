import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import TimelineItem, { Place } from '../TimelineItem';
import {
  styles,
  MINUTE_HEIGHT,
  MIN_ITEM_HEIGHT,
  GRID_SNAP_HEIGHT,
  GRID_TOP_OFFSET,
  TIMELINE_BLOCK_LEFT,
  TIMELINE_BLOCK_RIGHT,
} from '../../screens/ItineraryEditorScreen.styles';
import { timeToMinutes, toExactTime } from '../../../../utils/timeUtils';
import { useCoachmarkTarget } from '../../coachmark/CoachmarkContext';
import { AUTO_SCROLL_TICK_MS } from './editorConstants';

// 끌던 장소가 시간 칸에 붙을 때. 0.3초쯤에 멈추고 아주 조금만 지나쳤다 돌아온다.
const SNAP_SPRING = { duration: 200, dampingRatio: 0.8 };

const DraggableTimelineItem = React.memo(
  ({
    place,
    offsetMinutes,
    maxEndMinutes,
    minStartMinutes,
    dragStops,
    onDelete,
    onEditPlace,
    onDragEnd,
    onPress,
    onShowDetail,
    onOverflow,
    scrollRef: _scrollRef,
    requestAutoScroll,
    getScrollY,
    onItemDragStart,
    onItemDragEnd,
    disabled = false,
    isTourAnchor = false,
    isTourRunning = false,
    hideTopHandle = false,
    hideBottomHandle = false,
    seamDelta,
    seamIds,
    seamPending,
    onSeamSettled,
    seamStartTime,
    seamEndTime,
    pushedStartTime,
    pushedEndTime,
    placedStartTime,
    placedEndTime,
    onTimePreview,
    isMuted = false,
  }: {
    place: Place;
    offsetMinutes: number;
    maxEndMinutes: number;
    minStartMinutes: number;
    /** 이웃들이 밀릴 자리가 없어 멈춰야 하는 곳. getDragStops 참고. */
    dragStops?: {
      stops: { from: number; to: number }[];
      minStart: number;
      maxEnd: number;
    };
    onDelete: (placeId: string) => void;
    onEditPlace?: (place: Place) => void;
    onDragEnd: (
      placeId: string,
      newStartMinutes: number,
      newEndMinutes: number,
      /** 하루 끝(24:00)보다 더 끌어 늘린 분. 15분 단위이며 넘기지 않았으면 없다. */
      overflowMinutes?: number,
    ) => void;
    onPress?: (place: Place) => void;
    /** 블록의 ⓘ. 열쇠를 모르는 장소에는 주지 않아 단추가 서지 않는다. */
    onShowDetail?: (place: Place) => void;
    onOverflow?: () => void;
    scrollRef?: React.RefObject<ScrollView | null>;
    /** 손끝 자리를 주면 가장자리에서 시간표를 굴려 주고, 시킨 거리를 돌려준다. */
    requestAutoScroll?: (pointY: number) => number;
    /** 지금 얼마나 굴러가 있는지. 실제로 움직인 만큼만 블록에 반영한다. */
    getScrollY?: () => number;
    onItemDragStart?: (placeId: string) => void;
    onItemDragEnd?: () => void;
    disabled?: boolean;
    /** 첫 진입 안내는 그날 첫 블록 하나만 짚는다. */
    isTourAnchor?: boolean;
    isTourRunning?: boolean;
    /** 붙은 블록과의 경계 손잡이는 시간표가 따로 그린다. 그쪽 손잡이는 감춘다. */
    hideTopHandle?: boolean;
    hideBottomHandle?: boolean;
    /** 이웃과의 경계 손잡이를 끄는 동안 이 블록이 따라 늘고 줄 거리. */
    seamDelta?: SharedValue<number>;
    seamIds?: SharedValue<{ upper: string; lower: string }>;
    /** 경계 손잡이로 바뀐 시간을 기다리는 블록들. 여기 있으면 애니메이션 없이 바로 받는다. */
    seamPending?: React.MutableRefObject<Set<string>>;
    onSeamSettled?: (placeId: string) => void;
    /** 경계 손잡이를 끄는 동안 바뀔 시작·끝 시각. 그 경계에 닿은 쪽만 받는다. */
    seamStartTime?: string;
    seamEndTime?: string;
    /** 다른 블록을 옮기거나 늘리는 동안 이 블록이 밀려날 시각. 밀리지 않으면 없다. */
    pushedStartTime?: string;
    pushedEndTime?: string;
    /** 이 블록을 옮기거나 늘리는 동안, 지금 놓으면 실제로 저장될 시각. */
    placedStartTime?: string;
    placedEndTime?: string;
    /** 옮기거나 늘리는 동안 바뀔 시각을 알린다. 끝나면 null을 준다. */
    onTimePreview?: (
      preview: {
        placeId: string;
        startTime: string;
        endTime: string;
        isMove: boolean;
      } | null,
    ) => void;
    /** 다른 장소를 놓는 중. 회색으로 두고 누르는 것은 시간표가 받는다. */
    isMuted?: boolean;
  }) => {
    const blockTarget = useCoachmarkTarget('timelineBlock', isTourAnchor);
    const MIN_TOP_PX =
      GRID_TOP_OFFSET + (minStartMinutes - offsetMinutes) * MINUTE_HEIGHT;
    const RESIZE_MIN_TOP_PX =
      GRID_TOP_OFFSET +
      (Math.max(minStartMinutes, dragStops?.minStart ?? minStartMinutes) -
        offsetMinutes) *
        MINUTE_HEIGHT;
    const MAX_BOTTOM_PX =
      GRID_TOP_OFFSET + (maxEndMinutes - offsetMinutes) * MINUTE_HEIGHT;
    const resizeMaxEnd = Math.min(
      maxEndMinutes,
      dragStops?.maxEnd ?? maxEndMinutes,
    );
    /** 뒤 장소들의 자리를 남기려고 하루 끝보다 앞에서 멈추는지. */
    const stopsBeforeDayEnd = resizeMaxEnd < maxEndMinutes;
    const RESIZE_MAX_BOTTOM_PX =
      GRID_TOP_OFFSET + (resizeMaxEnd - offsetMinutes) * MINUTE_HEIGHT;

    const startMinutes = timeToMinutes(place.startTime);
    const endMinutes = timeToMinutes(place.endTime);
    const durationMinutes = endMinutes - startMinutes;
    const isCompact = durationMinutes < 30;

    const initialTop =
      (startMinutes - offsetMinutes) * MINUTE_HEIGHT + GRID_TOP_OFFSET;
    const calculatedHeight = durationMinutes * MINUTE_HEIGHT;
    const initialHeight = Math.max(calculatedHeight, MIN_ITEM_HEIGHT);

    const top = useSharedValue(initialTop);
    const height = useSharedValue(initialHeight);

    const startY = useSharedValue(0);
    /** 멈추기 전, 손끝이 가리키는 자리. 자동 스크롤도 여기에 더한다. */
    const wantedTop = useSharedValue(0);
    const startHeight = useSharedValue(0);
    // 하루 끝에 막혀도 손가락이 어디까지 갔는지 남겨, 넘긴 만큼을 알 수 있게 한다.
    const requestedBottom = useSharedValue(0);
    const isResizingTop = useSharedValue(0);
    const isResizingBottom = useSharedValue(0);
    const isDragging = useSharedValue(0);

    const exitOpacity = useSharedValue(1);
    const exitScale = useSharedValue(1);
    const exitTranslateY = useSharedValue(0);

    const placeId = place.id;

    // ── 시간을 늘리는 동안 블록에 바뀔 시간을 바로 보여 준다 ──
    const [resizeTime, setResizeTime] = useState<{
      startTime: string;
      endTime: string;
    } | null>(null);
    /** 마지막으로 알린 시간. 눈금이 바뀔 때만 다시 그린다. -1이면 늘리는 중이 아니다. */
    const resizeKey = useSharedValue(-1);
    /** 지금 잡은 곳. 15분으로 줄면 잡은 손잡이만 남기고, 옮길 때는 둘 다 감춘다. */
    const [heldEdge, setHeldEdge] = useState<'top' | 'bottom' | 'move' | null>(
      null,
    );
    const heldEdgeRef = useRef(heldEdge);
    heldEdgeRef.current = heldEdge;

    /** 블록에 보일 바뀔 시간. 제 손잡이로 늘리거나, 이웃과의 경계를 끌 때 있다. */
    const shownTime = React.useMemo(() => {
      if (resizeTime) {
        return placedStartTime && placedEndTime
          ? { startTime: placedStartTime, endTime: placedEndTime }
          : resizeTime;
      }
      if (!seamStartTime && !seamEndTime) return null;
      return {
        startTime: seamStartTime ?? place.startTime,
        endTime: seamEndTime ?? place.endTime,
      };
    }, [
      resizeTime,
      placedStartTime,
      placedEndTime,
      seamStartTime,
      seamEndTime,
      place.startTime,
      place.endTime,
    ]);
    const pushedTime = React.useMemo(
      () =>
        pushedStartTime && pushedEndTime
          ? { startTime: pushedStartTime, endTime: pushedEndTime }
          : null,
      [pushedStartTime, pushedEndTime],
    );
    // 한 줄짜리 블록에서는 잡지 않은 손잡이가 시간 글자에 닿아 끄는 동안 감춘다.
    const liveTime = shownTime ?? pushedTime;
    const isShownCompact =
      !!liveTime &&
      timeToMinutes(liveTime.endTime) - timeToMinutes(liveTime.startTime) < 30;

    const toShownTime = useCallback(
      (start: number, end: number) => ({
        // 저장할 때와 같은 방식이라 보이던 시간과 저장된 시간이 같다.
        startTime: toExactTime(start),
        endTime: toExactTime(end),
      }),
      [],
    );

    const showResizeTime = useCallback(
      (start: number, end: number) => {
        const time = toShownTime(start, end);
        setResizeTime(time);
        onTimePreview?.({ placeId, ...time, isMove: false });
      },
      [toShownTime, onTimePreview, placeId],
    );

    const showMoveTime = useCallback(
      (start: number, end: number) => {
        const time = toShownTime(start, end);
        setResizeTime(time);
        setHeldEdge('move');
        onTimePreview?.({ placeId, ...time, isMove: true });
      },
      [toShownTime, onTimePreview, placeId],
    );

    const clearLiveTime = useCallback(() => {
      setResizeTime(null);
      setHeldEdge(null);
      onTimePreview?.(null);
    }, [onTimePreview]);

    /** 옮기는 중 놓일 시각을 알린다. 손을 뗄 때의 계산과 같아야 한다. */
    const reportMove = useCallback(
      (blockTop: number) => {
        'worklet';
        const snapped =
          Math.round((blockTop - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) *
          GRID_SNAP_HEIGHT;
        const start = Math.min(
          Math.round(snapped / MINUTE_HEIGHT + offsetMinutes),
          maxEndMinutes - durationMinutes,
        );
        const end = start + durationMinutes;
        const key = start * 10000 + end;
        if (resizeKey.value === key) return;
        resizeKey.value = key;
        runOnJS(showMoveTime)(start, end);
      },
      [offsetMinutes, maxEndMinutes, durationMinutes, resizeKey, showMoveTime],
    );

    /** 놓을 수 없는 구간이면 그 끝에서 멈춘 자리를 준다. */
    const moveStops = dragStops?.stops;
    const stopAt = useCallback(
      (blockTop: number) => {
        'worklet';
        if (!moveStops) return blockTop;
        const start = Math.round(
          (Math.round((blockTop - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) *
            GRID_SNAP_HEIGHT) /
            MINUTE_HEIGHT +
            offsetMinutes,
        );
        for (const { from, to } of moveStops) {
          if (start > from && start < to) {
            return GRID_TOP_OFFSET + (to - offsetMinutes) * MINUTE_HEIGHT;
          }
        }
        return blockTop;
      },
      [moveStops, offsetMinutes],
    );

    /** 아래로 늘린 끝을 눈금에 맞춘 높이. 시작이 10:05여도 끝은 눈금에 온다. */
    const snapBottomHeight = (blockTop: number, blockHeight: number) => {
      'worklet';
      const toLine = (y: number, round: (value: number) => number) =>
        round((y - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) * GRID_SNAP_HEIGHT +
        GRID_TOP_OFFSET;
      const bottom = Math.min(
        toLine(blockTop + blockHeight, Math.round),
        toLine(RESIZE_MAX_BOTTOM_PX + 0.5, Math.floor),
      );
      const snapped = bottom - blockTop;
      return snapped < MIN_ITEM_HEIGHT - 0.5
        ? snapped + GRID_SNAP_HEIGHT
        : snapped;
    };

    /** 위로 늘린 시작을 눈금에 맞춘 자리. 끝은 움직이지 않는다. */
    const snapTop = (blockTop: number, bottom: number) => {
      'worklet';
      const snapped =
        Math.round((blockTop - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) *
          GRID_SNAP_HEIGHT +
        GRID_TOP_OFFSET;
      return Math.min(
        Math.max(RESIZE_MIN_TOP_PX, snapped),
        bottom - MIN_ITEM_HEIGHT,
      );
    };

    const reportResize = (blockTop: number, blockHeight: number) => {
      'worklet';
      const start = Math.round(
        (blockTop - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes,
      );
      const end = Math.round(start + blockHeight / MINUTE_HEIGHT);
      const key = start * 10000 + end;
      if (resizeKey.value === key) return;
      resizeKey.value = key;
      runOnJS(showResizeTime)(start, end);
    };

    // 끄는 동안의 값은 그때그때 읽기만 하므로 다시 실행할 까닭에 넣지 않는다.
    React.useEffect(() => {
      const newStartMinutes = timeToMinutes(pushedStartTime ?? place.startTime);
      const newEndMinutes = timeToMinutes(pushedEndTime ?? place.endTime);
      const newDurationMinutes = newEndMinutes - newStartMinutes;

      const newTop =
        (newStartMinutes - offsetMinutes) * MINUTE_HEIGHT + GRID_TOP_OFFSET;
      const newCalculatedHeight = newDurationMinutes * MINUTE_HEIGHT;
      const newHeight = Math.max(newCalculatedHeight, MIN_ITEM_HEIGHT);

      if (seamPending?.current.has(place.id)) {
        // 경계 손잡이로 끌어 이미 그 자리에 보이는 중이다. 다시 움직이면 되튄다.
        top.value = newTop;
        height.value = newHeight;
        onSeamSettled?.(place.id);
        return;
      }

      if (heldEdgeRef.current && isDragging.value === 1) {
        // 잡고 있는 동안 다른 편집자가 이 장소를 바꿨다. 손에 잡은 쪽은 그대로 두고
        // 나머지만 새 시각으로 맞춘다.
        if (heldEdgeRef.current === 'move') {
          height.value = newHeight;
          reportMove(top.value);
          return;
        }
        if (heldEdgeRef.current === 'bottom') {
          // 방금 쓴 값은 바로 읽히지 않으므로 계산한 값을 그대로 쓴다.
          const moved = newTop - top.value;
          const heldHeight = Math.max(height.value - moved, MIN_ITEM_HEIGHT);
          startHeight.value -= moved;
          top.value = newTop;
          height.value = heldHeight;
          reportResize(newTop, snapBottomHeight(newTop, heldHeight));
          return;
        }
        const newBottom = newTop + newHeight;
        const heldTop = Math.min(top.value, newBottom - MIN_ITEM_HEIGHT);
        startHeight.value = newBottom - startY.value;
        top.value = heldTop;
        height.value = newBottom - heldTop;
        const snappedTop = snapTop(heldTop, newBottom);
        reportResize(snappedTop, newBottom - snappedTop);
        return;
      }

      if (top.value !== newTop) {
        top.value = withSpring(newTop, SNAP_SPRING);
      }
      if (height.value !== newHeight) {
        height.value = withSpring(newHeight, SNAP_SPRING);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      place.id,
      seamPending,
      onSeamSettled,
      place.startTime,
      place.endTime,
      pushedStartTime,
      pushedEndTime,
      offsetMinutes,
      top,
      height,
    ]);

    const finishLiveTime = () => {
      'worklet';
      if (resizeKey.value === -1) return;
      resizeKey.value = -1;
      runOnJS(clearLiveTime)();
    };

    // ── 끌고 있는 블록이 가장자리에 닿으면 시간표를 굴린다 ──
    /** 끌고 있는 손끝의 화면 좌표. 워클릿에서 건너온다. */
    const dragPointY = useRef(0);
    const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
    /** 지난 번에 본 스크롤 자리. 실제로 움직인 만큼만 블록에 얹는다. */
    const seenScrollY = useRef(0);

    const stopBlockAutoScroll = useCallback(() => {
      if (autoScrollTimer.current === null) return;
      clearInterval(autoScrollTimer.current);
      autoScrollTimer.current = null;
    }, []);

    /**
     * 굴러간 만큼 블록도 같이 내려 준다.
     *
     * 블록의 자리는 눈금판 안에서의 거리이고, 굴리면 눈금판이 화면에서 밀린다.
     * 그대로 두면 손가락은 가만히 있는데 블록만 위로 빠져나간다. 끌기 시작한
     * 자리(startY)도 같이 밀어야 다음에 손이 움직일 때 되돌아가지 않는다.
     */
    const shiftByScroll = useCallback(
      (moved: number) => {
        if (!moved) return;
        const maxTop = MAX_BOTTOM_PX - height.value;
        const next = Math.max(
          MIN_TOP_PX,
          Math.min(wantedTop.value + moved, maxTop),
        );
        const applied = next - wantedTop.value;
        if (!applied) return;
        wantedTop.value = next;
        startY.value += applied;
        top.value = stopAt(next);
        reportMove(top.value);
      },
      [
        MAX_BOTTOM_PX,
        MIN_TOP_PX,
        height,
        top,
        startY,
        wantedTop,
        stopAt,
        reportMove,
      ],
    );

    const onDragPointMove = useCallback(
      (pointY: number) => {
        dragPointY.current = pointY;
        if (!requestAutoScroll || !getScrollY) return;
        if (autoScrollTimer.current !== null) return;

        seenScrollY.current = getScrollY();
        autoScrollTimer.current = setInterval(() => {
          const now = getScrollY();
          shiftByScroll(now - seenScrollY.current);
          seenScrollY.current = now;
          if (requestAutoScroll(dragPointY.current) === 0)
            stopBlockAutoScroll();
        }, AUTO_SCROLL_TICK_MS);
      },
      [requestAutoScroll, getScrollY, shiftByScroll, stopBlockAutoScroll],
    );

    useEffect(() => stopBlockAutoScroll, [stopBlockAutoScroll]);
    const isDeletingRef = useRef(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDeleteWithAnim = React.useCallback(() => {
      if (isDeletingRef.current) return;
      isDeletingRef.current = true;
      setIsDeleting(true);

      exitScale.value = withTiming(0.88, {
        duration: 220,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
      });
      exitTranslateY.value = withTiming(8, {
        duration: 220,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
      });
      exitOpacity.value = withTiming(
        0,
        { duration: 200, easing: Easing.out(Easing.cubic) },
        () => {
          runOnJS(onDelete)(placeId);
        },
      );
    }, [onDelete, placeId, exitOpacity, exitScale, exitTranslateY]);

    const handleEditPlace = React.useCallback(() => {
      if (isDeletingRef.current) return;
      onEditPlace ? onEditPlace(place) : onPress?.(place);
    }, [onEditPlace, onPress, place]);

    const panGestureMove = Gesture.Pan()
      .enabled(!disabled)
      .activateAfterLongPress(200)
      .onBegin(() => {
        if (isDeletingRef.current) return;
        startY.value = top.value;
        wantedTop.value = top.value;
      })
      .onStart(() => {
        isDragging.value = 1;
        // 집어도 크기는 그대로 둔다. 블록의 높이가 곧 머무는 시간이다.
        // 들린 것은 테두리로, 놓일 자리는 블록 안의 시간으로 알린다.
        reportMove(top.value);
        if (onItemDragStart) runOnJS(onItemDragStart)(placeId);
      })
      .onUpdate(event => {
        runOnJS(onDragPointMove)(event.absoluteY);
        const newTop = startY.value + event.translationY;
        const maxTop = MAX_BOTTOM_PX - height.value;
        const clampedTop = Math.max(MIN_TOP_PX, Math.min(newTop, maxTop));
        wantedTop.value = clampedTop;
        const stoppedTop = stopAt(clampedTop);
        top.value = stoppedTop;
        reportMove(stoppedTop);
      })
      .onEnd(() => {
        runOnJS(stopBlockAutoScroll)();
        isDragging.value = 0;
        const snappedTop =
          Math.round((top.value - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) *
            GRID_SNAP_HEIGHT +
          GRID_TOP_OFFSET;

        let newStartMinutes =
          (snappedTop - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes;
        let newEndMinutes = newStartMinutes + durationMinutes;

        if (newEndMinutes > maxEndMinutes) {
          newEndMinutes = maxEndMinutes;
          newStartMinutes = maxEndMinutes - durationMinutes;
          if (onOverflow) runOnJS(onOverflow)();
        }

        const finalTop =
          (newStartMinutes - offsetMinutes) * MINUTE_HEIGHT + GRID_TOP_OFFSET;
        top.value = withSpring(finalTop, SNAP_SPRING);

        runOnJS(onDragEnd)(place.id, newStartMinutes, newEndMinutes);
        if (onItemDragEnd) runOnJS(onItemDragEnd)();
      })
      .onFinalize((_event, success) => {
        runOnJS(stopBlockAutoScroll)();
        finishLiveTime();
        if (!success) {
          isDragging.value = 0;
          if (onItemDragEnd) runOnJS(onItemDragEnd)();
        }
      });

    // 잡고 있는 동안에는 다른 편집자가 바꿔 짧아져도 끌기를 끊지 않는다.
    const isTopResizeDisabled = disabled || (isCompact && heldEdge !== 'top');
    const panGestureResizeTop = Gesture.Pan()
      .enabled(!isTopResizeDisabled)
      .minDistance(4)
      .onBegin(() => {
        if (isDeletingRef.current) return;
        startY.value = top.value;
        startHeight.value = height.value;
      })
      .onStart(() => {
        isDragging.value = 1;
        reportResize(top.value, height.value);
        isResizingTop.value = withSpring(1);
        runOnJS(setHeldEdge)('top');
        if (onItemDragStart) runOnJS(onItemDragStart)(placeId);
      })
      .onUpdate(event => {
        const newTop = Math.max(
          RESIZE_MIN_TOP_PX,
          startY.value + event.translationY,
        );
        const newHeight = startHeight.value - (newTop - startY.value);

        if (newHeight >= MIN_ITEM_HEIGHT) {
          top.value = newTop;
          height.value = newHeight;

          const bottom = startY.value + startHeight.value;
          const finalTop = snapTop(newTop, bottom);
          reportResize(finalTop, bottom - finalTop);
        }
      })
      .onEnd(() => {
        isDragging.value = 0;
        const bottom = startY.value + startHeight.value;
        const finalTop = snapTop(top.value, bottom);
        const finalHeight = bottom - finalTop;

        top.value = withSpring(finalTop, SNAP_SPRING);
        height.value = withSpring(finalHeight, SNAP_SPRING);

        const newStartMinutes =
          (finalTop - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes;
        const newEndMinutes = newStartMinutes + finalHeight / MINUTE_HEIGHT;

        runOnJS(onDragEnd)(
          place.id,
          Math.round(newStartMinutes),
          Math.round(newEndMinutes),
        );
        if (onItemDragEnd) runOnJS(onItemDragEnd)();
      })
      .onFinalize((_event, success) => {
        isResizingTop.value = withSpring(0);
        finishLiveTime();
        if (!success) {
          isDragging.value = 0;
          if (onItemDragEnd) runOnJS(onItemDragEnd)();
        }
      });

    const panGestureResizeBottom = Gesture.Pan()
      .enabled(!disabled)
      .minDistance(4)
      .onBegin(() => {
        if (isDeletingRef.current) return;
        startHeight.value = height.value;
        requestedBottom.value = top.value + height.value;
      })
      .onStart(() => {
        isDragging.value = 1;
        reportResize(top.value, height.value);
        isResizingBottom.value = withSpring(1);
        runOnJS(setHeldEdge)('bottom');
        if (onItemDragStart) runOnJS(onItemDragStart)(placeId);
      })
      .onUpdate(event => {
        const wantedHeight = startHeight.value + event.translationY;
        requestedBottom.value = top.value + wantedHeight;
        const newHeight = Math.min(
          wantedHeight,
          RESIZE_MAX_BOTTOM_PX - top.value,
        );

        if (newHeight >= MIN_ITEM_HEIGHT) {
          height.value = newHeight;

          reportResize(top.value, snapBottomHeight(top.value, newHeight));
        }
      })
      .onEnd(() => {
        isDragging.value = 0;
        let finalHeight = snapBottomHeight(top.value, height.value);
        // 하루 끝이 24:00일 때만 넘긴 만큼을 다음 일차로 이어 넣을 수 있다.
        const overflowMinutes =
          !stopsBeforeDayEnd &&
          maxEndMinutes >= 24 * 60 &&
          requestedBottom.value > MAX_BOTTOM_PX
            ? Math.round(
                (requestedBottom.value - MAX_BOTTOM_PX) / MINUTE_HEIGHT / 15,
              ) * 15
            : 0;
        if (overflowMinutes >= 15) {
          finalHeight = Math.max(MAX_BOTTOM_PX - top.value, MIN_ITEM_HEIGHT);
        } else if (
          !stopsBeforeDayEnd &&
          top.value +
            Math.round(height.value / GRID_SNAP_HEIGHT) * GRID_SNAP_HEIGHT >
            MAX_BOTTOM_PX + 0.5
        ) {
          if (onOverflow) runOnJS(onOverflow)();
        }

        height.value = withSpring(finalHeight, SNAP_SPRING);

        const newStartMinutes =
          (top.value - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes;
        const newEndMinutes = newStartMinutes + finalHeight / MINUTE_HEIGHT;

        runOnJS(onDragEnd)(
          place.id,
          Math.round(newStartMinutes),
          Math.round(newEndMinutes),
          overflowMinutes >= 15 ? overflowMinutes : undefined,
        );
        if (onItemDragEnd) runOnJS(onItemDragEnd)();
      })
      .onFinalize((_event, success) => {
        isResizingBottom.value = withSpring(0);
        finishLiveTime();
        if (!success) {
          isDragging.value = 0;
          if (onItemDragEnd) runOnJS(onItemDragEnd)();
        }
      });

    const animatedStyle = useAnimatedStyle(() => {
      // 경계 손잡이를 끄는 동안: 위 블록은 끝이, 아래 블록은 시작이 같이 움직인다.
      const delta = seamDelta ? seamDelta.value : 0;
      const ids = seamIds ? seamIds.value : null;
      const isUpper = !!ids && ids.upper === placeId;
      const isLower = !!ids && ids.lower === placeId;
      return {
        position: 'absolute',
        top: top.value + (isLower ? delta : 0),
        height: height.value + (isUpper ? delta : 0) - (isLower ? delta : 0),
        left: TIMELINE_BLOCK_LEFT,
        right: TIMELINE_BLOCK_RIGHT,
        opacity: exitOpacity.value,
        transform: [
          { scale: exitScale.value },
          { translateY: exitTranslateY.value },
        ],
        zIndex: isDragging.value === 1 ? 100 : 1,
      };
    });

    const topHandleStyle = useAnimatedStyle(() => {
      return {
        transform: [
          { scaleX: 1 + isResizingTop.value * 0.14 },
          { scaleY: 1 + isResizingTop.value * 0.14 },
        ],
      };
    });

    const bottomHandleStyle = useAnimatedStyle(() => {
      return {
        transform: [
          { scaleX: 1 + isResizingBottom.value * 0.14 },
          { scaleY: 1 + isResizingBottom.value * 0.14 },
        ],
      };
    });

    return (
      <>
        <Animated.View
          ref={blockTarget}
          style={animatedStyle}
          pointerEvents={isDeleting || isMuted ? 'none' : 'auto'}
        >
          <GestureDetector gesture={panGestureMove}>
            <Animated.View style={styles.flex1}>
              <TimelineItem
                item={place}
                onDelete={handleDeleteWithAnim}
                onEditPlace={handleEditPlace}
                onShowDetail={
                  onShowDetail ? () => onShowDetail(place) : undefined
                }
                style={styles.flex1}
                isTourAnchor={isTourAnchor}
                isTourRunning={isTourRunning}
                resizeTime={shownTime}
                pushedTime={pushedTime}
                isMuted={isMuted}
              />
            </Animated.View>
          </GestureDetector>

          {/* 1칸(15분) 카드는 상단 핸들을 숨겨 카드 전체 이동 및 텍스트 시인성 확보 */}
          {/* 잡은 손잡이는 끝까지 남긴다. 도중에 없애면 끌기가 끊겨 저장되지 않는다. */}
          {((!isCompact && !hideTopHandle && !isMuted) ||
            heldEdge === 'top') && (
            <GestureDetector gesture={panGestureResizeTop}>
              <Animated.View style={styles.resizeHandleTop}>
                <Animated.View style={topHandleStyle}>
                  <View
                    style={[
                      styles.resizeHandleIndicator,
                      resizeTime && styles.resizeHandleIndicatorActive,
                      (heldEdge === 'move' ||
                        (isShownCompact && heldEdge !== 'top')) &&
                        styles.resizeHandleIndicatorHidden,
                    ]}
                  />
                </Animated.View>
              </Animated.View>
            </GestureDetector>
          )}

          {((!hideBottomHandle && !isMuted) || heldEdge === 'bottom') && (
            <GestureDetector gesture={panGestureResizeBottom}>
              <Animated.View
                style={[
                  styles.resizeHandleBottom,
                  isCompact && styles.resizeHandleBottomCompact,
                ]}
              >
                <Animated.View style={bottomHandleStyle}>
                  <View
                    style={[
                      styles.resizeHandleIndicator,
                      resizeTime && styles.resizeHandleIndicatorActive,
                      (heldEdge === 'move' ||
                        (isShownCompact && heldEdge !== 'bottom')) &&
                        styles.resizeHandleIndicatorHidden,
                    ]}
                  />
                </Animated.View>
              </Animated.View>
            </GestureDetector>
          )}
        </Animated.View>
      </>
    );
  },
);
DraggableTimelineItem.displayName = 'DraggableTimelineItem';

export default DraggableTimelineItem;
