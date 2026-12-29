import { useEffect, type RefObject } from 'react';
import { Keyboard, type TextInput } from 'react-native';

const FIRST_DELAY_MS = 250;
const RETRY_DELAY_MS = 400;
const MAX_TRIES = 3;

/**
 * 창이 열리면 입력칸에 초점을 주고 키보드를 연다.
 *
 * 창이 뜨는 도중에 초점을 주면 커서만 들어가고 키보드가 열리지 않는다. 뜨는 데 걸리는
 * 시간은 기기마다 달라서, 키보드가 안 열렸으면 초점을 뺐다가 다시 준다.
 */
export function useDialogFocus(
  inputRef: RefObject<TextInput | null>,
  active: boolean,
) {
  useEffect(() => {
    if (!active) return;
    let tries = 0;
    let timer = setTimeout(function focus() {
      const input = inputRef.current;
      // 그사이 키보드가 열렸거나 사용자가 다른 곳으로 옮겼으면 건드리지 않는다.
      if (tries > 0 && (Keyboard.isVisible() || !input?.isFocused())) return;
      if (tries > 0) input?.blur();
      input?.focus();
      tries += 1;
      if (tries < MAX_TRIES) timer = setTimeout(focus, RETRY_DELAY_MS);
    }, FIRST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [inputRef, active]);
}
