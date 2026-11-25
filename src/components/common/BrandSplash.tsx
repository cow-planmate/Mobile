import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Logo from './Logo';
import { normalize } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';

// 로고 SVG의 가로세로 비율(viewBox 109x24).
const LOGO_RATIO = 24 / 109;
const LOGO_WIDTH_RATIO = 0.55;
const LOGO_IN_MS = 600;
const TAGLINE_DELAY_MS = 150;
const RISE_PX = 8;

interface BrandSplashProps {
  /** 0이면 시작 화면이 덮고 있고 1이면 위로 다 걷힌 것. 메인 화면과 같은 값을 쓴다. */
  progress: Animated.Value;
  /** false면 그리지 않는다. */
  mounted: boolean;
  /** true인 동안은 터치를 받아 아래 메인이 눌리지 않게 한다. 걷히기 시작하면 false. */
  blocking?: boolean;
}

/**
 * 앱을 켜면 메인 화면 앞에 보이는 시작 화면. 시스템 시작 화면(메인색 바탕) 위에서
 * 로고가 떠오르며 나타나고, 진행값이 오르면 커튼처럼 위로 걷히며 메인이 올라온다.
 */
export default function BrandSplash({ progress, mounted, blocking = false }: BrandSplashProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const logoIn = useRef(new Animated.Value(0)).current;
  const taglineIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;
    let intro: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduceMotion => {
        if (cancelled) return;
        if (reduceMotion) {
          logoIn.setValue(1);
          taglineIn.setValue(1);
          return;
        }
        const run = (value: Animated.Value, delay: number) =>
          Animated.timing(value, {
            toValue: 1,
            duration: LOGO_IN_MS,
            delay,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          });
        intro = Animated.parallel([run(logoIn, 0), run(taglineIn, TAGLINE_DELAY_MS)]);
        intro.start();
      });
    return () => {
      cancelled = true;
      intro?.stop();
    };
  }, [mounted, logoIn, taglineIn]);

  if (!mounted) return null;

  const logoWidth = width * LOGO_WIDTH_RATIO;
  const rise = (value: Animated.Value) => ({
    opacity: value,
    transform: [
      { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [RISE_PX, 0] }) },
    ],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -height],
              }),
            },
          ],
        },
      ]}
      // 유지하는 동안은 보이지 않는 메인이 눌리지 않게 막고, 걷히기 시작하면 통과시킨다.
      pointerEvents={blocking ? 'auto' : 'none'}
      accessibilityLabel="planMate"
    >
      <StatusBar barStyle="light-content" />
      <Animated.View testID="splash-logo" style={rise(logoIn)}>
        <Logo
          width={logoWidth}
          height={logoWidth * LOGO_RATIO}
          color={tokens.colors.white}
        />
      </Animated.View>
      <Animated.View
        style={[styles.taglineBox, { bottom: insets.bottom + normalize(48) }, rise(taglineIn)]}
      >
        <Text style={styles.tagline}>함께 계획하고 떠나는 여행</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taglineBox: {
    position: 'absolute',
  },
  tagline: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.white,
    opacity: 0.85,
    letterSpacing: -0.2,
  },
});
