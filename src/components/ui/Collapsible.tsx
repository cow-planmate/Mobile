import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  open: boolean;
  /** 펼치고 접는 데 걸리는 시간 */
  duration?: number;
  children: React.ReactNode;
};

/**
 * 내용을 펼치고 접는 틀. 접힌 뒤에는 내용을 그리지 않는다.
 *
 * 처음부터 열려 있으면 한 번 접기 전까지는 틀이 높이에 손대지 않는다. 움직인 뒤에는
 * 안쪽에서 잰 높이를 그대로 따라가므로 내용이 늘거나 줄어도 잘리지 않는다.
 */
export default function Collapsible({ open, duration = 220, children }: Props) {
  const [mounted, setMounted] = useState(open);
  // 움직이기 직전의 높이. null이면 아직 틀이 높이에 손대지 않은 것이다.
  const [fixedHeight, setFixedHeight] = useState<number | null>(
    open ? null : 0,
  );
  const progress = useSharedValue(open ? 1 : 0);
  const height = useSharedValue(0);
  const moved = useSharedValue(!open);
  const lastHeight = useRef(0);
  const wasOpen = useRef(open);
  const waitingLayout = useRef(false);

  // 접은 채로 있다가 열면 내용을 먼저 그려야 높이를 잴 수 있다.
  if (open && !mounted) {
    setMounted(true);
    waitingLayout.current = true;
  }

  const move = useCallback(
    (to: 0 | 1) => {
      moved.value = true;
      progress.value = withTiming(
        to,
        { duration, easing: Easing.out(Easing.cubic) },
        finished => {
          if (finished && to === 0) runOnJS(setMounted)(false);
        },
      );
    },
    [duration, moved, progress],
  );

  useEffect(() => {
    if (wasOpen.current === open) return;
    // 처음 접을 때는 지금 높이로 틀을 먼저 굳힌 다음 움직여야 번쩍이지 않는다.
    if (fixedHeight === null) {
      setFixedHeight(lastHeight.current);
      return;
    }
    wasOpen.current = open;
    if (!open) waitingLayout.current = false;
    // 내용이 많으면 그리는 데 시간이 걸린다. 높이를 잰 뒤에 펼쳐야 움직임이 보인다.
    if (waitingLayout.current) return;
    move(open ? 1 : 0);
  }, [open, fixedHeight, move]);

  const frameStyle = useAnimatedStyle(() =>
    moved.value
      ? { height: height.value * progress.value, opacity: progress.value }
      : {},
  );

  if (!mounted) return null;

  return (
    <Animated.View
      style={[
        fixedHeight !== null && [styles.frame, { height: fixedHeight }],
        frameStyle,
      ]}
    >
      <View
        style={fixedHeight !== null && styles.floating}
        onLayout={event => {
          lastHeight.current = event.nativeEvent.layout.height;
          height.value = lastHeight.current;
          if (!waitingLayout.current) return;
          waitingLayout.current = false;
          move(1);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
  },
  // 띄워 두어야 틀 높이가 줄어도 내용이 제 높이를 지킨다.
  floating: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
