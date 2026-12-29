import {
  formatMonthDayDot,
  formatMonthDayWeekday,
  normalizeTime,
} from '../timeUtils';

describe('formatMonthDayDot', () => {
  it('연도 없이 월·일만 남긴다', () => {
    expect(formatMonthDayDot('2026-08-02')).toBe('08.02');
  });

  it('끝에 점을 붙이지 않는다', () => {
    expect(formatMonthDayDot('2026-08-22').endsWith('.')).toBe(false);
  });
});

describe('formatMonthDayWeekday', () => {
  it('월·일 바로 뒤에 요일을 괄호로 붙인다', () => {
    expect(formatMonthDayWeekday('2026-11-28')).toBe('11.28(토)');
    expect(formatMonthDayWeekday(new Date(2026, 10, 29))).toBe('11.29(일)');
  });

  it('값이 없으면 빈 문자열이다', () => {
    expect(formatMonthDayWeekday(null)).toBe('');
  });
});

describe('normalizeTime', () => {
  it('초가 붙어 있어도 시·분만 남긴다', () => {
    expect(normalizeTime('09:00:00')).toBe('09:00');
    expect(normalizeTime('09:00')).toBe('09:00');
  });

  it('값이 없으면 빈 문자열이다', () => {
    expect(normalizeTime(null)).toBe('');
    expect(normalizeTime(undefined)).toBe('');
  });
});
