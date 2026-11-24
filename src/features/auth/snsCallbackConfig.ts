import { OAUTH_CALLBACK_URL } from '@env';
import { resolveApiUrl } from '../../utils/apiUrl';

/** 소셜 로그인 결과를 읽어도 되는 출처: 우리 API와, 서버가 결과를 돌려보내는 웹 프론트 콜백 주소. */
export const getTrustedSnsOrigins = (): string[] => [
  resolveApiUrl(''),
  OAUTH_CALLBACK_URL,
];
