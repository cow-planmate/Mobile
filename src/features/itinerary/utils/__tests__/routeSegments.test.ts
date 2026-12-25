import { splitPathByPoints, tableTotalMinutes } from '../routeSegments';

const at = (lat: number, lng = 0) => ({ lat, lng });

describe('splitPathByPoints', () => {
  it('경로선을 장소에서 가장 가까운 곳마다 끊는다', () => {
    const path = [at(0), at(1), at(2.1), at(3), at(4)];
    expect(splitPathByPoints(path, [at(0), at(2), at(4)])).toEqual([
      [at(0), at(0), at(1), at(2.1), at(2)],
      [at(2), at(2.1), at(3), at(4), at(4)],
    ]);
  });

  it('같은 곳을 다시 지나도 순서대로 끊는다', () => {
    const path = [at(0), at(1), at(2), at(1), at(0)];
    const parts = splitPathByPoints(path, [at(0), at(2), at(1), at(0)])!;
    expect(parts.map(part => part.length)).toEqual([5, 4, 4]);
  });

  it('경로선이 없으면 null', () => {
    expect(splitPathByPoints(undefined, [at(0), at(1)])).toBeNull();
  });
});

describe('tableTotalMinutes', () => {
  const table = (durations: (number | null)[][]) => ({
    profile: 'driving',
    distances: [],
    durations,
  });

  it('이어지는 구간의 시간만 더한다', () => {
    expect(
      tableTotalMinutes(table([[0, 600, 9999], [null, 0, 900], []]), 3),
    ).toBe(25);
  });

  it('한 구간이라도 모르면 null', () => {
    expect(tableTotalMinutes(table([[0, 600], [null, 0, null]]), 3)).toBeNull();
    expect(tableTotalMinutes(null, 2)).toBeNull();
  });
});
