/**
 * SNS 로그인 WebView는 제공자 페이지를 거쳐 여러 번 이동한다. 콜백 URL의
 * 쿼리에 실린 code는 토큰으로 교환되는 자격 증명이므로, 우리가 정한 출처에서
 * 온 URL만 신뢰해야 한다. 출처를 확인하지 않으면 리다이렉트 체인에 끼어든
 * 다른 페이지가 code를 흘려넣을 수 있다.
 *
 * 신뢰하는 출처는 우리 API와, 서버가 결과를 돌려보내는 웹 프론트 콜백 주소다.
 * 서버는 성공·실패 모두 웹 프론트 주소로 리다이렉트하므로 API 출처만 믿으면
 * 앱이 결과를 읽지 못하고 웹 페이지가 그대로 보인다.
 */
const ORIGIN_PATTERN = /^(https?:\/\/[^/?#]+)/i;

const originOf = (url: string): string | null => {
  const matched = ORIGIN_PATTERN.exec((url ?? '').trim());
  return matched ? matched[1].toLowerCase() : null;
};

type TrustedBase = string | null | undefined;

export const isTrustedSnsCallbackUrl = (
  url: string | null | undefined,
  trustedBaseUrls: TrustedBase | TrustedBase[],
): boolean => {
  const target = originOf(url ?? '');
  if (!target) return false;
  const bases = Array.isArray(trustedBaseUrls)
    ? trustedBaseUrls
    : [trustedBaseUrls];
  return bases.some(base => originOf(base ?? '') === target);
};
