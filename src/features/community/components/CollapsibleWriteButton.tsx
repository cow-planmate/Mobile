import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  LayoutChangeEvent,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Pen from 'lucide-react-native/dist/esm/icons/pen';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { normalize } from '../../../utils/normalize';
import { CREATE_BUTTON_COLLAPSED } from '../../itinerary/utils/createButtonCollapse';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// 접고 펼치는 데 걸리는 시간. 단추 하나가 움직이는 것이라 길게 잡으면 굼뜬다.
const MOTION_MS = 240;

/**
 * 화면 오른쪽 아래에 떠 있는 글쓰기 단추. 여행기와 커뮤니티가 같이 쓴다.
 *
 * `open`이 true면 연필 아이콘과 글자를 펴 두고, false면 지름 48의 동그라미로 접는다.
 * 목록을 내리는 동안 카드를 덜 가리게 하려는 것이다. 펼친 너비와 글자 너비는 첫
 * 배치에서 재 둔다 — 글자 크기 설정에 따라 달라지므로 숫자로 박지 않는다. 두 화면이
 * 같은 부품을 쓰므로 너비가 늘 같다.
 */
export default function CollapsibleWriteButton({
  open,
  label = '글쓰기',
  accessibilityLabel,
  onPress,
}: {
  open: boolean;
  label?: string;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  const isKeyboardVisible = useKeyboardVisible();
  const [width, setWidth] = useState<number | null>(null);
  const [labelWidth, setLabelWidth] = useState<number | null>(null);
  // 1이면 펼침, 0이면 접힘. UI 스레드에서 돌려 목록이 스크롤되는 중에도
  // 자바스크립트 부하와 상관없이 프레임이 끊기지 않게 한다.
  const progress = useSharedValue(1);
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
    progress.value = withTiming(open ? 1 : 0, {
      duration: reduceMotion.current ? 0 : MOTION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [open, progress]);

  // normalize는 UI 스레드에서 부를 수 없어 애니메이션 밖에서 미리 계산한다.
  const paddingLeftOpen = normalize(14);
  const paddingRightOpen = normalize(18);
  const diameter = normalize(CREATE_BUTTON_COLLAPSED);
  const labelGap = normalize(6);

  const buttonStyle = useAnimatedStyle(() => ({
    paddingLeft: interpolate(progress.value, [0, 1], [0, paddingLeftOpen]),
    paddingRight: interpolate(progress.value, [0, 1], [0, paddingRightOpen]),
    ...(width !== null && {
      width: interpolate(progress.value, [0, 1], [diameter, width]),
    }),
  }));

  // 글자는 단추가 줄어들기 전에 먼저 사라지고, 펼칠 때는 거의 다 펴진 뒤에
  // 나타난다. 줄어드는 도중 글자가 잘려 "…"로 보이는 순간이 없게 한다.
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.55, 1], [0, 0, 1]),
    ...(labelWidth !== null && {
      width: interpolate(progress.value, [0, 1], [0, labelWidth]),
      marginLeft: interpolate(progress.value, [0, 1], [0, labelGap]),
    }),
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    if (width === null) setWidth(event.nativeEvent.layout.width);
  };
  const handleLabelLayout = (event: LayoutChangeEvent) => {
    if (labelWidth === null) setLabelWidth(event.nativeEvent.layout.width);
  };

  // 자판이 뜨면 화면이 줄어 단추가 자판 위로 올라온다. 검색 결과를 가리지 않게 치운다.
  if (isKeyboardVisible) return null;

  return (
    <AnimatedTouchable
      style={[styles.button, buttonStyle]}
      onLayout={handleLayout}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Pen size={normalize(18)} color={'#FFFFFF'} strokeWidth={2.2} />
      {/* 접힐 때 글자 너비까지 0으로 줄여야 아이콘이 한가운데에 온다 */}
      <Animated.Text
        style={[styles.text, labelStyle]}
        numberOfLines={1}
        onLayout={handleLabelLayout}
      >
        {label}
      </Animated.Text>
    </AnimatedTouchable>
  );
}

// 오른쪽 16 · 아래 20 · 높이 48. 떠 있는 단추라 그림자를 진하게(0.16) 쓴다.
const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: normalize(16),
    bottom: normalize(20),
    height: normalize(CREATE_BUTTON_COLLAPSED),
    borderRadius: normalize(24),
    backgroundColor: '#1344FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  text: {
    color: '#FFFFFF',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
  },
});
