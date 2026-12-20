import {
  getRegionSpots,
  getShowcaseSpots,
  MAX_REGION_SPOTS,
  REGION_SPOTS,
  SIDO_PHOTO_CITIES,
} from '../regionSpots';

describe('getRegionSpots', () => {
  it('그 지역의 명소를 돌려준다', () => {
    const spots = getRegionSpots('속초');
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.map(s => s.place)).toContain('울산바위');
  });

  it('사진이 없는 지역은 빈 목록이다', () => {
    expect(getRegionSpots('없는도시')).toEqual([]);
    expect(getRegionSpots('')).toEqual([]);
  });

  it('한 지역당 최대 장수를 넘기지 않는다', () => {
    Object.keys(REGION_SPOTS).forEach(region => {
      expect(getRegionSpots(region).length).toBeLessThanOrEqual(
        MAX_REGION_SPOTS,
      );
    });
  });
});

describe('getShowcaseSpots', () => {
  it('요청한 장수만큼 돌려준다', () => {
    expect(getShowcaseSpots(3)).toHaveLength(3);
    expect(getShowcaseSpots()).toHaveLength(MAX_REGION_SPOTS);
  });

  it('지역이 겹치지 않는다', () => {
    for (let i = 0; i < 30; i += 1) {
      const regions = getShowcaseSpots().map(s => s.region);
      expect(new Set(regions).size).toBe(regions.length);
    }
  });

  it('어느 지역의 명소인지 함께 담는다', () => {
    getShowcaseSpots().forEach(spot => {
      expect(spot.region).toBeTruthy();
      expect(REGION_SPOTS[spot.region as string]).toBeDefined();
      expect(REGION_SPOTS[spot.region as string].map(s => s.place)).toContain(
        spot.place,
      );
    });
  });

  it('여러 번 부르면 같은 목록만 나오지는 않는다', () => {
    const runs = new Set(
      Array.from({ length: 20 }, () =>
        getShowcaseSpots()
          .map(s => s.place)
          .join('|'),
      ),
    );
    expect(runs.size).toBeGreaterThan(1);
  });
});

describe('getRegionSpots 시·도 대표 사진', () => {
  it('시·도를 직접 고르면 그 시·도 도시들의 사진을 번갈아 모은다', () => {
    const spots = getRegionSpots('강원');
    expect(spots).toHaveLength(MAX_REGION_SPOTS);
    // 한 도시 사진만 이어지지 않고 도시마다 첫 장씩 나온다.
    expect(spots.map(s => s.place)).toEqual(
      ['강릉', '속초', '춘천', '평창', '양양'].map(
        city => REGION_SPOTS[city][0].place,
      ),
    );
  });

  it('사진이 없는 도시는 소속 시·도의 대표 사진으로 대신한다', () => {
    const spots = getRegionSpots('성남', '경기');
    expect(spots.length).toBeGreaterThan(0);
    const gyeonggi = [...REGION_SPOTS['수원'], ...REGION_SPOTS['가평']].map(
      s => s.place,
    );
    spots.forEach(spot => expect(gyeonggi).toContain(spot.place));
  });

  it('도시 자체의 사진이 있으면 시·도 사진보다 먼저 쓴다', () => {
    expect(getRegionSpots('수원', '경기')).toEqual(
      REGION_SPOTS['수원'].slice(0, MAX_REGION_SPOTS),
    );
  });

  it('이름이 시·도와 같은 도시 사진이 있으면 그것을 쓴다', () => {
    expect(getRegionSpots('서울', '서울')).toEqual(REGION_SPOTS['서울']);
  });

  it('사진이 있는 도시가 하나도 없는 시·도는 빈 목록이다', () => {
    expect(getRegionSpots('세종')).toEqual([]);
    expect(getRegionSpots('청주', '충북')).toEqual([]);
  });

  it('시·도별 사진 도시는 모두 실제 사진 목록에 있다', () => {
    Object.values(SIDO_PHOTO_CITIES)
      .flat()
      .forEach(city => expect(REGION_SPOTS[city]).toBeDefined());
  });
});
