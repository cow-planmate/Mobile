import { useEffect } from 'react';
import { AppState } from 'react-native';
import Toast from 'react-native-toast-message';
import { useWebSocket } from '../../../contexts/WebSocketContext';

/** 지난번에 보내지 못한 채 앱이 꺼졌으면, 다시 켰을 때 남은 변경을 마저 보낸다. */
export function useResumeUnsentEdits(isLoggedIn: boolean) {
  const { resumeUnsentEdits, subscribeToMessages, unsubscribeFromMessages } =
    useWebSocket();

  useEffect(() => {
    if (!subscribeToMessages) return;
    const handleMessage = (message: any) => {
      if (message?.type !== 'resumed') return;
      Toast.show({
        type: 'success',
        text1: '지난번 편집을 저장했어요',
        text2: message.planName,
        position: 'top',
        visibilityTime: 3000,
      });
    };
    subscribeToMessages(handleMessage);
    return () => unsubscribeFromMessages(handleMessage);
  }, [subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if (!isLoggedIn || !resumeUnsentEdits) return;
    void resumeUnsentEdits();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void resumeUnsentEdits();
    });
    return () => subscription.remove();
  }, [isLoggedIn, resumeUnsentEdits]);
}
