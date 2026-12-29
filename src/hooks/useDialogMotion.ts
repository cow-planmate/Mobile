import { useEffect, useState } from 'react';
import {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const ENTER_MS = 200;
const EXIT_MS = 160;

/**
 * 가운데 창이 함께 쓰는 열림과 닫힘. 배경은 옅어지고 카드는 살짝 커지며 나타난다.
 *
 * Modal에는 visible 대신 mounted를 준다. 닫힐 때 언마운트를 늦춰 퇴장 동작이 보인다.
 */
export function useDialogMotion(visible: boolean) {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, {
        duration: ENTER_MS,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }
    progress.value = withTiming(
      0,
      { duration: EXIT_MS, easing: Easing.in(Easing.cubic) },
      finished => {
        if (finished) runOnJS(setMounted)(false);
      },
    );
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    // 0.96에서 1로. 더 크게 잡으면 튀어나오는 느낌이라 절제한다.
    transform: [{ scale: 0.96 + progress.value * 0.04 }],
  }));

  return { mounted, backdropStyle, cardStyle };
}
