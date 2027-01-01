import { keepWords } from '../keepWords';

jest.unmock('../keepWords');

describe('keepWords', () => {
  it('낱말 안 글자 사이에만 줄바꿈 금지 표시를 끼운다', () => {
    expect(keepWords('부탁드려요')).toBe('부\u2060탁\u2060드\u2060려\u2060요');
  });

  it('띄어쓰기는 그대로 둬서 거기서는 줄이 바뀐다', () => {
    expect(keepWords('추천 부탁')).toBe('추\u2060천 부\u2060탁');
  });

  it('표시를 지우면 원문이 된다', () => {
    const text = '제주 3일, 뚜벅이로 다녀온 후기';
    expect(keepWords(text).replace(/\u2060/g, '')).toBe(text);
  });

  it('빈 글과 한 글자는 그대로다', () => {
    expect(keepWords('')).toBe('');
    expect(keepWords('가')).toBe('가');
  });
});
