import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HAS_LAUNCHED_KEY } from '../constants/storageKeys';

/** 설치 뒤 첫 실행에서 시작 화면을 최소한 보여 주는 시간. */
export const FIRST_LAUNCH_SPLASH_MS = 1800;

/** 이후 실행에서도 모션이 보이도록 최소한 보여 주는 시간. */
export const RELAUNCH_SPLASH_MS = 900;

export const getSplashMinDurationMs = (isFirstLaunch: boolean): number =>
  isFirstLaunch ? FIRST_LAUNCH_SPLASH_MS : RELAUNCH_SPLASH_MS;

/**
 * 이 기기에서 처음 실행하는지 읽고, 처음이면 기록을 남긴다.
 * 저장소를 읽지 못하면 사용자를 기다리게 하지 않도록 첫 실행이 아닌 것으로 본다.
 */
export async function readIsFirstLaunch(): Promise<boolean> {
  try {
    const launched = await AsyncStorage.getItem(HAS_LAUNCHED_KEY);
    if (launched) return false;
  } catch {
    return false;
  }
  try {
    await AsyncStorage.setItem(HAS_LAUNCHED_KEY, '1');
  } catch {
    // 기록하지 못하면 다음에도 첫 실행으로 보일 뿐이다.
  }
  return true;
}

/**
 * 시작 화면을 언제까지 보여 줄지 정한다. 로그인 정보 읽기가 끝나고, 첫 실행이면
 * 최소 시간이 지난 뒤에 false가 된다.
 */
export function useSplashGate(isInitializing: boolean): { visible: boolean } {
  const startedAtRef = useRef(Date.now());
  const [minMs, setMinMs] = useState<number | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let cancelled = false;
    readIsFirstLaunch().then(isFirst => {
      if (!cancelled) setMinMs(getSplashMinDurationMs(isFirst));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isInitializing || minMs === null) return;
    const remaining = Math.max(0, minMs - (Date.now() - startedAtRef.current));
    const timer = setTimeout(() => setVisible(false), remaining);
    return () => clearTimeout(timer);
  }, [isInitializing, minMs]);

  return { visible };
}
