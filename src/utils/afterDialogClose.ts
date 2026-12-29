import { AppState, Platform } from 'react-native';

// iOS는 초점 소식이 없어 창이 닫히는 시간만 기다린다. 안드로이드의 값은 소식을 놓쳤을 때를 위한 것이다.
const LIMIT_MS = Platform.OS === 'android' ? 2000 : 300;

/**
 * 떠 있던 창이 닫혀 화면이 초점을 돌려받으면 부른다. 그 전에 입력칸을 열면 커서만
 * 들어가고 키보드가 열리지 않는다. 소식이 없으면 잠시 뒤에 부른다.
 *
 * @returns 기다리기를 그만두는 함수
 */
export function afterDialogClose(callback: () => void) {
  const cancel = () => {
    focused.remove();
    clearTimeout(timer);
  };
  const run = () => {
    cancel();
    callback();
  };
  const focused = AppState.addEventListener('focus', run);
  const timer = setTimeout(run, LIMIT_MS);
  return cancel;
}
