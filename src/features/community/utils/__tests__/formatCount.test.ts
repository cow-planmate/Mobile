import { formatCount } from '../formatCount';

describe('formatCount', () => {
  it('1,000 미만은 그대로 쓴다', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(999)).toBe('999');
  });

  it('천 단위는 소수 첫째 자리까지 버림한다', () => {
    expect(formatCount(1000)).toBe('1천');
    expect(formatCount(1840)).toBe('1.8천');
    expect(formatCount(9999)).toBe('9.9천');
  });

  it('만 단위는 소수 첫째 자리까지 버림한다', () => {
    expect(formatCount(10000)).toBe('1만');
    expect(formatCount(12840)).toBe('1.2만');
    expect(formatCount(153200)).toBe('15.3만');
  });
});
