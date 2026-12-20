import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StatusBar, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Logo from './Logo';

// 로고 SVG의 가로세로 비율(viewBox 109x24).
const LOGO_RATIO = 24 / 109;
// 안드로이드 시스템 시작 화면(res/drawable/splash_logo.xml)의 로고와 같은 크기여야 넘어갈 때 튀지 않는다.
// 시스템 쪽은 이 180보다 1.2% 줄여 그려, 기기에서 재 보면 두 로고가 같다.
const LOGO_WIDTH = 180;

/** 시작 화면이 서서히 사라지는 시간. 파란 면이 갑자기 사라지는 어색함만 덜어 낼 만큼 짧다. */
export const FADE_MS = 250;

interface BrandSplashProps {
  /** false가 되면 서서히 사라진 뒤 그리지 않는다. */
  mounted: boolean;
  /** true인 동안은 터치를 받아 아래 메인이 눌리지 않게 한다. */
  blocking?: boolean;
}

/**
 * 앱을 켜면 메인 화면 앞에 보이는 시작 화면. 로고가 처음부터 그대로 보이고,
 * 준비가 끝나면 0.25초 동안 서서히 투명해지며 메인이 드러난다.
 * 움직임 줄이기가 켜져 있으면 서서히 사라지지 않고 바로 사라진다.
 */
export default function BrandSplash({
  mounted,
  blocking = false,
}: BrandSplashProps) {
  // 사라지는 동안에는 mounted가 false여도 계속 그린다.
  const [shown, setShown] = useState(mounted);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (mounted) {
      cancelAnimation(opacity);
      opacity.value = 1;
      setShown(true);
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduceMotion => {
        if (cancelled) return;
        if (reduceMotion) {
          setShown(false);
          return;
        }
        opacity.value = withTiming(
          0,
          { duration: FADE_MS, easing: Easing.out(Easing.quad) },
          finished => {
            if (finished) runOnJS(setShown)(false);
          },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [mounted, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  if (!shown) return null;

  return (
    <Animated.View
      style={[styles.container, fadeStyle]}
      // 유지하는 동안은 보이지 않는 메인이 눌리지 않게 막는다. 사라지기 시작하면 통과시킨다.
      pointerEvents={blocking ? 'auto' : 'none'}
      accessibilityLabel="planMate"
    >
      <StatusBar barStyle="light-content" />
      <View testID="splash-logo">
        <Logo
          width={LOGO_WIDTH}
          height={LOGO_WIDTH * LOGO_RATIO}
          color={'#FFFFFF'}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
