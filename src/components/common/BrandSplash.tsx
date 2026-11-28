import React from 'react';
import { StatusBar, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Logo from './Logo';
import { tokens } from '../../theme/tokens';

// 로고 SVG의 가로세로 비율(viewBox 109x24).
const LOGO_RATIO = 24 / 109;
// 안드로이드 시스템 시작 화면(res/drawable/splash_logo.xml)의 로고 가로 180dp와 같아야 넘어갈 때 튀지 않는다.
const LOGO_WIDTH = 180;

interface BrandSplashProps {
  /** 0이면 시작 화면이 덮고 있고 1이면 위로 다 걷힌 것. */
  progress: SharedValue<number>;
  /** false면 그리지 않는다. */
  mounted: boolean;
  /** true인 동안은 터치를 받아 아래 메인이 눌리지 않게 한다. 걷히기 시작하면 false. */
  blocking?: boolean;
}

/**
 * 앱을 켜면 메인 화면 앞에 보이는 시작 화면. 로고가 처음부터 그대로 보이고,
 * 진행값이 오르면 커튼처럼 위로 걷히며 메인이 올라온다.
 */
export default function BrandSplash({ progress, mounted, blocking = false }: BrandSplashProps) {
  const { height } = useWindowDimensions();

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -progress.value * height }],
  }));

  if (!mounted) return null;

  return (
    <Animated.View
      renderToHardwareTextureAndroid
      shouldRasterizeIOS
      style={[styles.container, containerStyle]}
      // 유지하는 동안은 보이지 않는 메인이 눌리지 않게 막고, 걷히기 시작하면 통과시킨다.
      pointerEvents={blocking ? 'auto' : 'none'}
      accessibilityLabel="planMate"
    >
      <StatusBar barStyle="light-content" />
      <View testID="splash-logo">
        <Logo
          width={LOGO_WIDTH}
          height={LOGO_WIDTH * LOGO_RATIO}
          color={tokens.colors.white}
        />
      </View>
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
});
