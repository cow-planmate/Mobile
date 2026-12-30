import type { RefObject } from 'react';
import type { TextInput } from 'react-native';

/**
 * 쓰던 칸이 사라지면 안드로이드가 남은 칸을 먼저 골라 두는데, 이때는 키보드가 열리지 않고
 * 이미 고른 칸이라 focus()도 건너뛴다. 한 번 풀었다가 골라 키보드까지 연다.
 */
export const focusField = (ref: RefObject<TextInput | null>) => {
  if (ref.current?.isFocused()) ref.current.blur();
  ref.current?.focus();
};
