/**
 * 인터넷이 없으면 요청은 기본적으로 실패하지 않고 멈춰 있어, 화면이 빈 목록으로 잘못 보인다.
 * 바로 실패로 끝내 '다시 시도'를 보여 주고, 다시 연결되면 저절로 새로 받는다.
 */
export const FAIL_WHEN_OFFLINE = {
  networkMode: 'always',
  refetchOnReconnect: true,
} as const;
