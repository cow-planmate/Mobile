import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  Easing,
  SharedValue,
  cancelAnimation,
  runOnJS,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/** 시작 화면이 위로 걷히는 시간. */
export const REVEAL_MS = 800;

/** 시작 화면이 걷히는 곡선. */
export const REVEAL_EASING = Easing.bezier(0.7, 0, 0.2, 1);

/** 메인 화면이 아래에서 올라와 자리 잡는 곡선. */
export const MAIN_EASING = Easing.bezier(0.2, 0.8, 0.2, 1);

/**
 * 시작 화면과 메인 화면의 전환 진행값을 각각 Reanimated UI 스레드에서 구동한다.
 * 0이면 시작 화면이 덮고 있고 1이면 걷힘이 끝난 것이다.
 * 움직임 줄이기 설정이 켜져 있으면 모션 없이 바로 끝낸다.
 */
export function useSplashReveal(visible: boolean): {
  progress: SharedValue<number>;
  mainProgress: SharedValue<number>;
  splashMounted: boolean;
} {
  const progress = useSharedValue(0);
  const mainProgress = useSharedValue(0);
  const reduceMotionRef = useRef<boolean | null>(null);
  const cancelledRef = useRef(false);
  const [splashMounted, setSplashMounted] = useState(true);

  const finishReveal = useCallback(() => {
    if (!cancelledRef.current) {
      setSplashMounted(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(enabled => {
        if (!cancelled) reduceMotionRef.current = enabled;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (visible) {
      cancelledRef.current = true;
      cancelAnimation(progress);
      cancelAnimation(mainProgress);
      progress.value = 0;
      mainProgress.value = 0;
      setSplashMounted(true);
      return;
    }
    cancelledRef.current = false;

    const startReveal = (reduceMotion: boolean) => {
      if (cancelledRef.current) return;
      if (reduceMotion) {
        progress.value = 1;
        mainProgress.value = 1;
        setSplashMounted(false);
        return;
      }
      progress.value = withTiming(
        1,
        { duration: REVEAL_MS, easing: REVEAL_EASING },
        finished => {
          if (finished) {
            runOnJS(finishReveal)();
          }
        },
      );
      mainProgress.value = withTiming(1, {
        duration: REVEAL_MS,
        easing: MAIN_EASING,
      });
    };

    if (reduceMotionRef.current !== null) {
      startReveal(reduceMotionRef.current);
    } else {
      AccessibilityInfo.isReduceMotionEnabled()
        .catch(() => false)
        .then(startReveal);
    }

    return () => {
      cancelledRef.current = true;
      cancelAnimation(progress);
      cancelAnimation(mainProgress);
    };
  }, [visible, progress, mainProgress, finishReveal]);

  return { progress, mainProgress, splashMounted };
}
