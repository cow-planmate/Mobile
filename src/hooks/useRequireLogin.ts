import { useCallback } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import {
  LoginPromptReason,
  useLoginPromptStore,
} from '../store/useLoginPromptStore';

/**
 * 로그인이 필요한 행동을 감싼다. 로그인 상태면 바로 실행하고, 비회원이면
 * 로그인 유도 시트를 띄우며 행동을 보관해 로그인 뒤에 이어서 실행한다.
 */
export function useRequireLogin() {
  const isLoggedIn = useAuthStore(state => !!state.user);
  const open = useLoginPromptStore(state => state.open);

  return useCallback(
    (reason: LoginPromptReason, action: () => void) => {
      if (isLoggedIn) {
        action();
        return;
      }
      open(reason, action);
    },
    [isLoggedIn, open],
  );
}
