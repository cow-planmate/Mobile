import React, { useEffect } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { View } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import {
  styles,
  MINUTE_HEIGHT,
  GRID_SNAP_HEIGHT,
  GRID_TOP_OFFSET,
  TIMELINE_BLOCK_LEFT,
  TIMELINE_BLOCK_RIGHT,
  SEAM_TOUCH_HEIGHT,
} from '../../screens/ItineraryEditorScreen.styles';

/** 경계를 한 번에 옮길 수 있는 가장 짧은 블록 길이(분). */
const MIN_BLOCK_MINUTES = 15;

/**
 * 붙어 있는 두 블록의 경계에 하나만 놓는 크기 손잡이.
 *
 * 끌면 경계가 움직여 위 블록의 끝과 아래 블록의 시작이 함께 바뀐다.
 * 각 블록의 크기는 15분보다 줄지 않는다. 손을 뗄 때 15분 눈금에 붙는다.
 */
const SeamHandle = React.memo(function SeamHandle({
  upperId,
  lowerId,
  seamDelta,
  seamIds,
  boundaryMinutes,
  upperStartMinutes,
  lowerEndMinutes,
  offsetMinutes,
  disabled = false,
  isActive = false,
  onPreview,
  onMove,
  onDragStart,
  onDragEnd,
}: {
  upperId: string;
  lowerId: string;
  /** 끄는 동안 경계가 옮겨진 거리(px). 두 블록이 읽어 같이 늘고 줄어든다. */
  seamDelta: SharedValue<number>;
  /** 지금 끄는 경계가 어느 두 블록 사이인지. */
  seamIds: SharedValue<{ upper: string; lower: string }>;
  /** 위 블록의 끝이자 아래 블록의 시작(분). */
  boundaryMinutes: number;
  upperStartMinutes: number;
  lowerEndMinutes: number;
  offsetMinutes: number;
  disabled?: boolean;
  /** 이 손잡이를 끄는 중인지. 파란색으로 알린다. */
  isActive?: boolean;
  /** 끄는 동안 바뀔 경계(분). 눈금이 바뀔 때만 알리고, 끝나면 null을 준다. */
  onPreview?: (boundaryMinutes: number | null) => void;
  onMove: (newBoundaryMinutes: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}) {
  const baseY =
    GRID_TOP_OFFSET + (boundaryMinutes - offsetMinutes) * MINUTE_HEIGHT;
  const minY =
    GRID_TOP_OFFSET +
    (upperStartMinutes + MIN_BLOCK_MINUTES - offsetMinutes) * MINUTE_HEIGHT;
  const maxY =
    GRID_TOP_OFFSET +
    (lowerEndMinutes - MIN_BLOCK_MINUTES - offsetMinutes) * MINUTE_HEIGHT;

  // 손잡이의 세로 자리를 하나의 값으로만 둔다. 끄는 동안은 손끝을 따르고, 손을 떼면
  // 눈금에 붙은 자리에 그대로 둔다. 새 시간이 반영돼도 같은 자리라 움직이지 않는다.
  // (끌린 거리와 새 경계를 더해 그리면 반영되는 순간 한 번 아래로 튄다.)
  const posY = useSharedValue(baseY);
  const pressed = useSharedValue(0);
  /** 마지막으로 알린 경계(분). -1이면 끄는 중이 아니다. */
  const previewed = useSharedValue(-1);

  /** 잡은 순간의 자리. 끄는 동안 경계가 밀려도 손끝을 따르게 한다. */
  const grabbedY = useSharedValue(baseY);

  /** 두 블록이 15분보다 줄지 않는 눈금에 맞춘다. 맞는 눈금이 없으면 제자리다. */
  const snapToLine = (y: number) => {
    'worklet';
    const toLine = (value: number, round: (line: number) => number) =>
      round((value - GRID_TOP_OFFSET) / GRID_SNAP_HEIGHT) * GRID_SNAP_HEIGHT +
      GRID_TOP_OFFSET;
    const low = toLine(minY - 0.5, Math.ceil);
    const high = toLine(maxY + 0.5, Math.floor);
    if (low > high) return baseY;
    return Math.max(low, Math.min(toLine(y, Math.round), high));
  };

  const reportPreview = (y: number) => {
    'worklet';
    const minutes = Math.round(
      (snapToLine(y) - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes,
    );
    if (previewed.value === minutes) return;
    previewed.value = minutes;
    if (onPreview) runOnJS(onPreview)(minutes);
  };

  // 끄는 동안의 값은 그때그때 읽기만 하므로 다시 실행할 까닭에 넣지 않는다.
  useEffect(() => {
    if (previewed.value !== -1) {
      // 끄는 동안 다른 편집자가 경계를 밀었다. 손끝 자리는 그대로 두고 거리만 다시 잰다.
      const y = Math.max(minY, Math.min(posY.value, maxY));
      posY.value = y;
      seamDelta.value = y - baseY;
      reportPreview(y);
      return;
    }
    posY.value = baseY;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseY, minY, maxY, posY]);

  const pan = Gesture.Pan()
    .enabled(!disabled)
    .minDistance(4)
    .onStart(() => {
      seamIds.value = { upper: upperId, lower: lowerId };
      seamDelta.value = 0;
      grabbedY.value = baseY;
      pressed.value = withSpring(1);
      reportPreview(baseY);
      if (onDragStart) runOnJS(onDragStart)();
    })
    .onUpdate(event => {
      const y = Math.max(
        minY,
        Math.min(grabbedY.value + event.translationY, maxY),
      );
      posY.value = y;
      seamDelta.value = y - baseY;
      reportPreview(y);
    })
    .onEnd(() => {
      const snapped = snapToLine(posY.value);
      const minutes =
        (snapped - GRID_TOP_OFFSET) / MINUTE_HEIGHT + offsetMinutes;
      if (Math.round(minutes) === boundaryMinutes) {
        // 제자리면 원래 자리로 되돌린다.
        posY.value = withSpring(baseY);
        seamDelta.value = withSpring(0);
        return;
      }
      // 눈금에 붙은 자리에 그대로 둔다. 블록은 새 시간이 반영될 때 이 자리를 제 값으로
      // 받아 가며 끌린 거리를 비운다.
      posY.value = snapped;
      seamDelta.value = snapped - baseY;
      runOnJS(onMove)(Math.round(minutes));
    })
    .onFinalize((_event, success) => {
      pressed.value = withSpring(0);
      if (previewed.value !== -1) {
        previewed.value = -1;
        if (onPreview) runOnJS(onPreview)(null);
      }
      if (!success) {
        posY.value = withSpring(baseY);
        seamDelta.value = withSpring(0);
      }
      if (onDragEnd) runOnJS(onDragEnd)();
    });

  const rowStyle = useAnimatedStyle(() => ({
    top: posY.value - SEAM_TOUCH_HEIGHT / 2,
  }));

  const handleStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + pressed.value * 0.14 },
      { scaleY: 1 + pressed.value * 0.14 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.seamHandleRow,
        { left: TIMELINE_BLOCK_LEFT, right: TIMELINE_BLOCK_RIGHT },
        rowStyle,
      ]}
    >
      <GestureDetector gesture={pan}>
        <View
          style={styles.seamHandleTouch}
          accessibilityRole="adjustable"
          accessibilityLabel="두 블록의 경계 시간 조절"
        >
          <Animated.View style={handleStyle}>
            <View
              style={[
                styles.resizeHandleIndicator,
                isActive && styles.seamHandleIndicatorActive,
              ]}
            />
          </Animated.View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
});

export default SeamHandle;
