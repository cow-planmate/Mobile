import React from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { REVEAL_EASING } from './useSplashReveal';

const START_OFFSET_PX = 24;
const START_OPACITY = 0.6;
const MAIN_EASING = Easing.bezier(0.2, 0.8, 0.2, 1);
const SAMPLES = 8;

/**
 * 메인의 곡선(0.2,0.8,0.2,1)을 시작 화면의 진행값 기준 구간 점들로 옮긴다.
 * 네이티브 구동은 보간의 easing 옵션을 받지 않아, 같은 시간 t에서
 * (시작 화면 진행값, 메인 곡선 값) 쌍을 골라 점으로 잇는다.
 */
const points = Array.from({ length: SAMPLES + 1 }, (_, i) => {
  const t = i / SAMPLES;
  return { p: REVEAL_EASING(t), v: MAIN_EASING(t) };
});
const inputRange = points.map(pt => pt.p);

interface SplashRevealProps {
  /** 시작 화면과 같은 진행값. 0에서 1로 오르며 메인이 아래에서 올라와 자리 잡는다. */
  progress: Animated.Value;
  children: React.ReactNode;
}

/** 메인 화면을 감싸, 시작 화면이 걷히는 동안 24px 아래에서 올라오며 또렷해지게 한다. */
export default function SplashReveal({ progress, children }: SplashRevealProps) {
  return (
    <Animated.View
      testID="splash-reveal"
      style={[
        styles.fill,
        {
          opacity: progress.interpolate({
            inputRange,
            outputRange: points.map(pt => START_OPACITY + (1 - START_OPACITY) * pt.v),
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange,
                outputRange: points.map(pt => START_OFFSET_PX * (1 - pt.v)),
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
