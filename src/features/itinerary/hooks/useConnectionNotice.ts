import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';

/** 이보다 짧은 끊김은 알리지 않는다. 화면을 열 때와 앱으로 돌아올 때 잠깐씩 끊겨 있다. */
const NOTICE_DELAY_MS = 3000;

const subscribeOnline = (listener: () => void) =>
  onlineManager.subscribe(listener);
const getIsOnline = () => onlineManager.isOnline();

/** 편집 화면의 실시간 연결이 끊긴 채로 있는지. 다시 이어지면 토스트로 알린다. */
export function useConnectionNotice(isConnected: boolean, enabled: boolean) {
  const isOnline = useSyncExternalStore(subscribeOnline, getIsOnline);
  const [isActive, setIsActive] = useState(
    AppState.currentState !== 'background',
  );
  const [isOffline, setIsOffline] = useState(false);
  const isOfflineRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setIsActive(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  const isLinked = isConnected && isOnline;
  useEffect(() => {
    // 앱을 내려 두면 연결을 일부러 끊으므로 세지 않는다.
    if (!enabled || !isActive) return;
    if (isLinked) {
      if (!isOfflineRef.current) return;
      isOfflineRef.current = false;
      setIsOffline(false);
      Toast.show({ type: 'success', text1: '다시 연결됐어요' });
      return;
    }
    const timer = setTimeout(() => {
      isOfflineRef.current = true;
      setIsOffline(true);
    }, NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, isActive, isLinked]);

  return enabled && isOffline;
}
