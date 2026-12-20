/** 버튼이 아직 막혀 있는 이유. 다 정했거나 만드는 중이면 비운다. */
export const buildSubmitHint = (
  destination: string,
  dateText: string,
  paxText: string,
): string => {
  const missing = [
    !destination && '여행지',
    !dateText && '기간',
    !paxText && '인원',
  ].filter(Boolean) as string[];
  if (missing.length === 0) return '';
  if (missing.length === 3)
    return '여행지, 기간, 인원을 모두 정하면 만들 수 있어요';
  const last = missing[missing.length - 1];
  const object = last === '여행지' ? `${last}를` : `${last}을`;
  if (missing.length === 1) return `${object} 정해 주세요`;
  // 두 항목: 앞 말의 받침에 따라 와/과를 고른다.
  const joined = missing[0] === '여행지' ? '여행지와' : `${missing[0]}과`;
  return `${joined} ${object} 정해 주세요`;
};
