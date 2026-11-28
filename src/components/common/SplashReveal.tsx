import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';

const START_OFFSET_PX = 24;
const START_OPACITY = 0.6;

interface SplashRevealProps {
  /** 메인 화면 전환 진행값. 0에서 1로 오르며 메인이 아래에서 올라와 자리 잡는다. */
  progress: SharedValue<number>;
  /** 전환 중에는 하위 트리를 하드웨어 텍스처로 캐싱해 투명도 합성 프레임 드랍을 막는다. */
  rasterize?: boolean;
  children: React.ReactNode;
}

/** 메인 화면을 감싸, 시작 화면이 걷히는 동안 24px 아래에서 올라오며 또렷해지게 한다. */
export default function SplashReveal({
  progress,
  rasterize = false,
  children,
}: SplashRevealProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: START_OPACITY + (1 - START_OPACITY) * progress.value,
    transform: [{ translateY: START_OFFSET_PX * (1 - progress.value) }],
  }));

  return (
    <Animated.View
      testID="splash-reveal"
      renderToHardwareTextureAndroid={rasterize}
      shouldRasterizeIOS={rasterize}
      style={[styles.fill, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
