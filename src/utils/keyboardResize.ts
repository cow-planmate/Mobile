import { DeviceEventEmitter, Platform } from 'react-native';

/**
 * 자판이 열린 채 높이만 바뀔 때(이모지 자판, 안내 띠 등) 자판 윗변의 자리를 알려 준다.
 *
 * 안드로이드의 Keyboard는 열리고 닫힐 때만 알려 줘서 MainActivity가 따로 보낸다.
 * iOS는 높이가 바뀔 때도 keyboardWillShow가 다시 오므로 필요 없다.
 */
export const addKeyboardResizeListener = (
  listener: (screenY: number) => void,
) =>
  Platform.OS === 'android'
    ? DeviceEventEmitter.addListener('keyboardResize', listener)
    : { remove: () => {} };
