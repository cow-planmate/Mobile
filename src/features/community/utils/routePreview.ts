/**
 * 피드 카드의 첫날 코스 줄에 장소를 몇 곳까지 넣을지 정한다.
 *
 * 글자 폭을 글꼴 크기(em) 단위로 어림해, 정해진 줄 수 안에 "→ 외 N곳"까지
 * 들어가는 만큼만 장소를 채운다. 화면이 넓으면 더 많이, 좁으면 덜 보인다.
 */

const HANGUL_OR_CJK = /[ᄀ-ᇿ㄰-㆏가-힯一-鿿]/;

// 한글은 거의 정사각, 공백은 좁고, 영문·숫자·기호는 그 사이로 본다.
const charWidthEm = (ch: string) => {
  if (ch === ' ') return 0.3;
  if (HANGUL_OR_CJK.test(ch)) return 0.95;
  return 0.6;
};

export const textWidthEm = (text: string) =>
  Array.from(text).reduce((sum, ch) => sum + charWidthEm(ch), 0);

export const ROUTE_PREFIX = 'DAY 1 ';
const ARROW_EM = textWidthEm(' → ');

// 줄 끝에서 단어가 통째로 다음 줄로 넘어가며 버려지는 폭을 감안해 조금 덜 채운다.
// 한글은 글자 단위로 줄이 바뀌어 버려지는 폭이 작다.
const FILL_RATIO = 0.95;

// "외"와 숫자가 서로 다른 줄로 갈라지지 않게 줄바꿈 없는 공백으로 잇는다.
export const restLabel = (rest: number) => `외 ${rest}곳`;

export function fitRoutePreview(
  places: string[],
  placeCount: number,
  lineWidthEm: number,
  maxLines = 2,
): { shown: string[]; rest: number } {
  const budget = lineWidthEm * maxLines * FILL_RATIO;
  let used = textWidthEm(ROUTE_PREFIX);
  const shown: string[] = [];

  for (let i = 0; i < places.length; i += 1) {
    const next = used + (i > 0 ? ARROW_EM : 0) + textWidthEm(places[i]);
    const restAfter = placeCount - (i + 1);
    const reserve =
      restAfter > 0 ? ARROW_EM + textWidthEm(restLabel(restAfter)) : 0;
    // 첫 장소는 길어도 넣는다. 넘치면 줄 끝 말줄임으로 처리된다.
    if (shown.length > 0 && next + reserve > budget) break;
    shown.push(places[i]);
    used = next;
  }

  return { shown, rest: Math.max(0, placeCount - shown.length) };
}
