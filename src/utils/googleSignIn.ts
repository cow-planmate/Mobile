import { NativeModules } from 'react-native';
import { GOOGLE_WEB_CLIENT_ID } from '@env';

const { GoogleSignIn } = NativeModules;

/** 사용자가 계정 선택 창을 닫았을 때 던지는 오류. 안내 없이 조용히 넘긴다. */
export class GoogleSignInCanceledError extends Error {
  constructor() {
    super('구글 로그인을 취소했어요.');
    this.name = 'GoogleSignInCanceledError';
  }
}

const NATIVE_ERROR_MESSAGES: Record<string, string> = {
  NO_ACCOUNT: '기기에 로그인할 구글 계정이 없어요. 계정을 추가한 뒤 다시 시도해 주세요.',
};

/**
 * 안드로이드 Credential Manager로 구글 ID 토큰을 받는다.
 * 서버는 웹 클라이언트 ID로 발급된 토큰만 받으므로 Android 클라이언트 ID를 넘기지 않는다.
 */
export async function requestGoogleIdToken(): Promise<string> {
  if (!GoogleSignIn || !GOOGLE_WEB_CLIENT_ID) {
    throw new Error('구글 로그인을 사용할 수 없어요.');
  }

  try {
    return await GoogleSignIn.signIn(GOOGLE_WEB_CLIENT_ID);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'CANCELED') throw new GoogleSignInCanceledError();
    throw new Error(
      (code && NATIVE_ERROR_MESSAGES[code]) ||
        '구글 로그인에 실패했어요. 다시 시도해 주세요.',
    );
  }
}
