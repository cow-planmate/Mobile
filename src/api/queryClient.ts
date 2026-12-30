import { AppState } from 'react-native';
import {
  QueryClient,
  focusManager,
  onlineManager,
} from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import axios from 'axios';

onlineManager.setEventListener(setOnline => {
  return NetInfo.addEventListener(state => {
    setOnline(!!state.isConnected);
  });
});

// 웹과 달리 앱은 화면에 다시 돌아온 것을 알려 줘야 한다. 이게 없으면 refetchOnWindowFocus가 듣지 않는다.
focusManager.setEventListener(setFocused => {
  const subscription = AppState.addEventListener('change', state => {
    setFocused(state === 'active');
  });
  return () => subscription.remove();
});

const shouldRetryQuery = (failureCount: number, error: unknown) => {
  if (failureCount >= 1 || !axios.isAxiosError(error)) {
    return false;
  }

  const status = error.response?.status;
  return (
    status === undefined || status === 408 || status === 429 || status >= 500
  );
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false, 
      staleTime: 1000 * 60 * 5, 
      gcTime: 1000 * 60 * 10, 
    },
    mutations: {
      // 기본값이면 인터넷이 없을 때 안내 없이 멈춰 있다가 다시 연결된 뒤 뒤늦게 보내진다.
      // 바로 실패로 끝내 화면이 알리게 한다.
      networkMode: 'always',
    },
  },
});
