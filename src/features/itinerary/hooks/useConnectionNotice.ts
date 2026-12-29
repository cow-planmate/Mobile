import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';

/** 이보다 짧은 끊김은 알리지 않는다. 화면을 열 때와 앱으로 돌아올 때 잠깐씩 끊겨 있다. */
const NOTICE_DELAY_MS = 3000;

const subscribeOnline = (listener: () => void) =>
  onlineManager.subscribe(listener);
const getIsOnline = () => onlineManager.isOnline();

/** connecting은 처음 잇는 데 오래 걸리는 중, lost는 이어졌다 끊겼거나 인터넷이 없는 상태. */
export type ConnectionNotice = 'connecting' | 'lost' | null;

/** 편집 화면의 실시간 연결이 이어지지 않은 채로 있는지. 끊겼다 다시 이어지면 토스트로 알린다. */
export function useConnectionNotice(
  isConnected: boolean,
  enabled: boolean,
): ConnectionNotice {
  const isOnline = useSyncExternalStore(subscribeOnline, getIsOnline);
  const [isActive, setIsActive] = useState(
    AppState.currentState !== 'background',
  );
  const [notice, setNotice] = useState<ConnectionNotice>(null);
  const isOfflineRef = useRef(false);
  const wasLinkedRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setIsActive(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  const isLinked = isConnected && isOnline;
  useEffect(() => {
    if (!enabled) wasLinkedRef.current = false;
    // 앱을 내려 두면 연결을 일부러 끊으므로 세지 않는다.
    if (!enabled || !isActive) return;
    if (isLinked) {
      if (isOfflineRef.current) {
        isOfflineRef.current = false;
        setNotice(null);
        // 처음 이어지는 데 오래 걸린 것은 끊겼다 이어진 것이 아니다.
        if (wasLinkedRef.current) {
          Toast.show({ type: 'success', text1: '다시 연결됐어요' });
        }
      }
      // 보기 화면의 연결이 남아 있다가 곧 끊기기도 하므로 잠깐 이어진 것은 세지 않는다.
      const linkTimer = setTimeout(() => {
        wasLinkedRef.current = true;
      }, NOTICE_DELAY_MS);
      return () => clearTimeout(linkTimer);
    }
    const timer = setTimeout(() => {
      isOfflineRef.current = true;
      setNotice(wasLinkedRef.current ? 'lost' : 'connecting');
    }, NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, isActive, isLinked]);

  if (!enabled || !notice) return null;
  return isOnline ? notice : 'lost';
}
