/**
 * 한글을 띄어쓰기에서만 줄바꿈하게 한다.
 *
 * 안드로이드는 한글을 글자 사이 어디서든 끊어서 "부탁드 / 려요"처럼 낱말이 갈라진다.
 * 낱말 안 글자 사이에 줄바꿈을 막는 표시(U+2060, 눈에 보이지 않음)를 끼우면
 * 줄은 띄어쓰기에서만 바뀐다. 화면에 그리는 글에만 쓰고 원문·접근성 문구에는 쓰지 않는다.
 */
const WORD_JOINER = '\u2060';

export const keepWords = (text: string): string =>
  text
    .split(' ')
    .map(word => word.split('').join(WORD_JOINER))
    .join(' ');
