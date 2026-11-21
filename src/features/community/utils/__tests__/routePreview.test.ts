import { fitRoutePreview, textWidthEm } from '../routePreview';

const places = [
  '부산 감천문화마을',
  '국제시장 먹자골목',
  'BIFF 광장',
  '용두산 자갈치 관광특구',
  '흰여울문화마을',
  '태종대',
  '송도 해상케이블카',
  '부산역',
];

describe('fitRoutePreview', () => {
  it('한글은 영문·공백보다 넓게 어림한다', () => {
    expect(textWidthEm('가')).toBeGreaterThan(textWidthEm('A'));
    expect(textWidthEm('A')).toBeGreaterThan(textWidthEm(' '));
  });

  it('폰 폭(한 줄 약 27em)에서는 두 줄에 들어가는 만큼만 넣고 나머지를 접는다', () => {
    const { shown, rest } = fitRoutePreview(places, 12, 27);
    expect(shown.length).toBeGreaterThan(4);
    expect(shown.length).toBeLessThan(places.length);
    expect(rest).toBe(12 - shown.length);
  });

  it('폭이 넓으면 더 많이 넣는다', () => {
    const narrow = fitRoutePreview(places, 12, 27).shown.length;
    const wide = fitRoutePreview(places, 12, 40).shown.length;
    expect(wide).toBeGreaterThan(narrow);
  });

  it('모두 들어가면 남은 곳이 없다', () => {
    expect(fitRoutePreview(['공항', '숙소'], 2, 27)).toEqual({
      shown: ['공항', '숙소'],
      rest: 0,
    });
  });

  it('폭이 아주 좁아도 첫 장소는 보여 준다', () => {
    expect(fitRoutePreview(places, 12, 5)).toEqual({
      shown: ['부산 감천문화마을'],
      rest: 11,
    });
  });
});
