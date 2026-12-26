import React, { useRef } from 'react';
import { ProfileLoginSheet } from '../../features/auth';
import {
  LOGIN_PROMPT_MESSAGES,
  LoginPromptReason,
  useLoginPromptStore,
} from '../../store/useLoginPromptStore';

/**
 * 비회원이 로그인이 필요한 행동을 눌렀을 때 뜨는 시트. 상단 로그인 시트와 같은 모양에
 * 제목만 하려던 행동에 맞춘다. 앱 전체에서 하나만 두고 useLoginPromptStore의 reason으로 연다.
 */
export default function LoginPromptSheet() {
  const reason = useLoginPromptStore(state => state.reason);
  const confirm = useLoginPromptStore(state => state.confirm);
  const dismiss = useLoginPromptStore(state => state.dismiss);

  // 닫히는 동안 문구가 비어 보이지 않도록 마지막 이유를 기억한다.
  const lastReasonRef = useRef<LoginPromptReason>('savePlan');
  if (reason) lastReasonRef.current = reason;

  return (
    <ProfileLoginSheet
      visible={reason !== null}
      title={LOGIN_PROMPT_MESSAGES[lastReasonRef.current]}
      onClose={dismiss}
      onProceed={confirm}
      onGoogleAbort={dismiss}
    />
  );
}
