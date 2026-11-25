import React from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

const START_OFFSET_PX = 24;
const START_OPACITY = 0.6;

interface SplashRevealProps {
  /** 시작 화면과 같은 진행값. 0에서 1로 오르며 메인이 아래에서 올라와 자리 잡는다. */
  progress: Animated.Value;
  children: React.ReactNode;
}

/** 메인 화면을 감싸, 시작 화면이 걷히는 동안 24px 아래에서 올라오며 또렷해지게 한다. */
export default function SplashReveal({ progress, children }: SplashRevealProps) {
  const easing = Easing.bezier(0.2, 0.8, 0.2, 1);
  return (
    <Animated.View
      testID="splash-reveal"
      style={[
        styles.fill,
        {
          opacity: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [START_OPACITY, 1],
            easing,
          }),
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [START_OFFSET_PX, 0],
                easing,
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
