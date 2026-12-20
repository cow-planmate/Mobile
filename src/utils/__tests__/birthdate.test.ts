import {
  birthdateFromInput,
  formatBirthdateInput,
  isValidBirthdate,
} from '../birthdate';

describe('formatBirthdateInput', () => {
  it('숫자만 남기고 점을 자동으로 넣는다', () => {
    expect(formatBirthdateInput('2')).toBe('2');
    expect(formatBirthdateInput('2000')).toBe('2000');
    expect(formatBirthdateInput('20000')).toBe('2000.0');
    expect(formatBirthdateInput('2000051')).toBe('2000.05.1');
    expect(formatBirthdateInput('20000515')).toBe('2000.05.15');
  });

  it('숫자가 아닌 글자와 8자리를 넘는 숫자는 버린다', () => {
    expect(formatBirthdateInput('2000.05.15')).toBe('2000.05.15');
    expect(formatBirthdateInput('abc2000-05-15999')).toBe('2000.05.15');
    expect(formatBirthdateInput('')).toBe('');
  });
});

describe('birthdateFromInput', () => {
  it('8자리를 다 쓰면 하이픈 형식으로 바꾼다', () => {
    expect(birthdateFromInput('2000.05.15')).toBe('2000-05-15');
  });

  it('덜 쓰면 빈 문자열이다', () => {
    expect(birthdateFromInput('2000.05.1')).toBe('');
    expect(birthdateFromInput('')).toBe('');
  });
});

describe('isValidBirthdate', () => {
  it('있는 날짜만 통과시킨다', () => {
    expect(isValidBirthdate('2000-02-29')).toBe(true);
    expect(isValidBirthdate('2001-02-29')).toBe(false);
    expect(isValidBirthdate('2000-13-01')).toBe(false);
    expect(isValidBirthdate('2000-04-31')).toBe(false);
    expect(isValidBirthdate('1899-01-01')).toBe(false);
    expect(isValidBirthdate('2000-1-1')).toBe(false);
  });
});
