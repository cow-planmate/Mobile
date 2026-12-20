import { buildSubmitHint } from '../submitHint';

describe('buildSubmitHint', () => {
  it('아무것도 정하지 않았으면 모두 정해야 한다고 알린다', () => {
    expect(buildSubmitHint('', '', '')).toBe(
      '여행지, 기간, 인원을 모두 정하면 만들 수 있어요',
    );
  });

  it('하나만 남았으면 그것만 알린다', () => {
    expect(buildSubmitHint('제주', '12.20(일)', '')).toBe('인원을 정해 주세요');
    expect(buildSubmitHint('제주', '', '성인 1명')).toBe('기간을 정해 주세요');
    expect(buildSubmitHint('', '12.20(일)', '성인 1명')).toBe(
      '여행지를 정해 주세요',
    );
  });

  it('둘이 남았으면 받침에 맞는 조사로 이어 알린다', () => {
    expect(buildSubmitHint('제주', '', '')).toBe('기간과 인원을 정해 주세요');
    expect(buildSubmitHint('', '12.20(일)', '')).toBe(
      '여행지와 인원을 정해 주세요',
    );
    expect(buildSubmitHint('', '', '성인 1명')).toBe(
      '여행지와 기간을 정해 주세요',
    );
  });

  it('다 정했으면 비운다', () => {
    expect(buildSubmitHint('제주', '12.20(일)', '성인 1명')).toBe('');
  });
});
