/**
 * 목록에서 조회·추천·댓글 수를 짧게 쓴다. 1,000 미만은 그대로, 그 위는 소수 첫째 자리까지
 * 버림해서 천·만 단위로 쓴다 (1,840 → 1.8천, 12,840 → 1.2만). 올림하면 실제보다 커 보인다.
 */
export const formatCount = (count: number): string => {
  if (count < 1000) return String(count);
  const [unit, base] = count < 10000 ? ['천', 1000] : ['만', 10000];
  const value = Math.floor((count / (base as number)) * 10) / 10;
  return `${String(value).replace(/\.0$/, '')}${unit}`;
};
