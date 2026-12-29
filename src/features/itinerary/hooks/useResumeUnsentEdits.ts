import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useWebSocket } from '../../../contexts/WebSocketContext';

/** 지난번에 보내지 못한 채 앱이 꺼졌으면, 다시 켰을 때 남은 변경을 마저 보낸다. */
export function useResumeUnsentEdits(isLoggedIn: boolean) {
  const { resumeUnsentEdits } = useWebSocket();

  useEffect(() => {
    if (!isLoggedIn || !resumeUnsentEdits) return;
    void resumeUnsentEdits();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void resumeUnsentEdits();
    });
    return () => subscription.remove();
  }, [isLoggedIn, resumeUnsentEdits]);
}
