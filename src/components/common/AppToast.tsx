import React from 'react';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toastConfig } from './toastConfig';

/**
 * 토스트가 뜨는 자리. 앱 맨 위에 하나 두고, 창(Modal) 안에도 따로 둔다.
 *
 * 창은 앱 위에 별도 층으로 떠서 맨 위 토스트를 가린다. 라이브러리는 가장 나중에
 * 나타난 자리에 토스트를 띄우므로, 창 안에 두면 창이 열린 동안에는 창 위에 뜬다.
 */
export default function AppToast({ offset = 0 }: { offset?: number }) {
  const insets = useSafeAreaInsets();
  return <Toast config={toastConfig} topOffset={insets.top + offset} />;
}
