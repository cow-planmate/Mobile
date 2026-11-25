import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/** 시작 화면이 위로 걷히는 시간. */
export const REVEAL_MS = 800;

/** 시작 화면이 걷히는 곡선. 메인 화면의 보간도 이 곡선을 기준으로 짠다. */
export const REVEAL_EASING = Easing.bezier(0.7, 0, 0.2, 1);

/**
 * 시작 화면이 걷히는 진행값을 만든다. 0이면 시작 화면이 덮고 있고 1이면 걷힘이 끝난 것이다.
 * 시작 화면과 메인 화면이 같은 값으로 움직여 둘이 어긋나지 않는다.
 * 움직임 줄이기 설정이 켜져 있으면 모션 없이 바로 끝낸다.
 */
export function useSplashReveal(visible: boolean): {
  progress: Animated.Value;
  splashMounted: boolean;
} {
  const progress = useRef(new Animated.Value(0)).current;
  const [splashMounted, setSplashMounted] = useState(true);

  useEffect(() => {
    if (visible) {
      progress.setValue(0);
      setSplashMounted(true);
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduceMotion => {
        if (cancelled) return;
        if (reduceMotion) {
          progress.setValue(1);
          setSplashMounted(false);
          return;
        }
        Animated.timing(progress, {
          toValue: 1,
          duration: REVEAL_MS,
          easing: REVEAL_EASING,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && !cancelled) setSplashMounted(false);
        });
      });
    return () => {
      cancelled = true;
      progress.stopAnimation();
    };
  }, [visible, progress]);

  return { progress, splashMounted };
}
