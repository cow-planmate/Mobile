import { joinWebUrl } from '../webUrl';

describe('joinWebUrl', () => {
  it('기준 주소가 슬래시로 끝나도 슬래시를 한 번만 둔다', () => {
    expect(joinWebUrl('https://web.example/', 'complete?id=1')).toBe(
      'https://web.example/complete?id=1',
    );
    expect(joinWebUrl('https://web.example///', 'travel/7')).toBe(
      'https://web.example/travel/7',
    );
  });

  it('기준 주소가 슬래시 없이 끝나도 같은 결과다', () => {
    expect(joinWebUrl('https://web.example', 'complete?id=1')).toBe(
      'https://web.example/complete?id=1',
    );
  });

  it('경로가 슬래시로 시작해도 한 번만 둔다', () => {
    expect(joinWebUrl('https://web.example/', '/travel/7')).toBe(
      'https://web.example/travel/7',
    );
  });

  it('앞뒤 공백은 무시한다', () => {
    expect(joinWebUrl('  https://web.example/ ', 'travel/7')).toBe(
      'https://web.example/travel/7',
    );
  });
});
