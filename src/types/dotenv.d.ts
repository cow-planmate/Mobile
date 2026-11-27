
declare module '@env' {
  export const API_URL: string;
  export const KAKAO_APP_KEY: string;
  export const WEB_URL: string;
  /** 서버가 소셜 로그인 결과를 돌려보내는 웹 프론트 콜백 주소 */
  export const OAUTH_CALLBACK_URL: string;
  /** 네이티브 구글 로그인용 웹 클라이언트 ID (Android 클라이언트 ID가 아님) */
  export const GOOGLE_WEB_CLIENT_ID: string;
}
