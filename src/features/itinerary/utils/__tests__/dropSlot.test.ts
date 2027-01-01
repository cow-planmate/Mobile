import { findDropSlot, listDropSlots } from '../dropSlot';

const DAY = { min: 540, max: 1200 }; // 09:00 ~ 20:00
const HOUR = 60;

describe('findDropSlot', () => {
  it('빈 곳이면 그 자리를 그대로 준다', () => {
    expect(findDropSlot(600, HOUR, [], DAY)).toEqual({
      start: 600,
      end: 660,
      moved: false,
    });
  });

  it('15분 눈금에 맞춘다', () => {
    expect(findDropSlot(607, HOUR, [], DAY)).toEqual({
      start: 600,
      end: 660,
      moved: false,
    });
  });

  it('겹치면 가장 가까운 빈자리로 비켜선다', () => {
    // 10:00~11:00이 차 있고 10:00에 놓으려 하면 09:00으로 앞당긴다
    const busy = [{ start: 600, end: 660 }];
    expect(findDropSlot(600, HOUR, busy, DAY)).toEqual({
      start: 540,
      end: 600,
      moved: true,
    });
  });

  it('앞이 막혀 있으면 뒤로 비켜선다', () => {
    // 09:00~11:00이 통째로 차 있으면 11:00으로 민다
    const busy = [{ start: 540, end: 660 }];
    expect(findDropSlot(600, HOUR, busy, DAY)).toEqual({
      start: 660,
      end: 720,
      moved: true,
    });
  });

  it('같은 거리면 앞쪽을 고른다', () => {
    // 10:00~11:00이 찼고 09:00과 11:00이 모두 60분 거리다
    const busy = [{ start: 600, end: 660 }];
    const result = findDropSlot(600, HOUR, busy, DAY);
    expect(result?.start).toBe(540);
  });

  it('밀어야 할 거리가 한계를 넘으면 포기한다', () => {
    const busy = [{ start: 540, end: 1200 }];
    expect(findDropSlot(600, HOUR, busy, DAY)).toBeNull();
  });

  it('하루의 끝을 넘겨 놓지 않는다', () => {
    expect(findDropSlot(1190, HOUR, [], DAY)).toEqual({
      start: 1140,
      end: 1200,
      moved: false,
    });
  });

  it('하루의 시작보다 앞에 놓지 않는다', () => {
    expect(findDropSlot(400, HOUR, [], DAY)).toEqual({
      start: 540,
      end: 600,
      moved: false,
    });
  });

  it('여러 구간 사이의 틈을 찾아낸다', () => {
    const busy = [
      { start: 540, end: 660 },
      { start: 720, end: 840 },
    ];
    // 11:00~12:00(660~720)이 유일한 틈이다
    expect(findDropSlot(700, HOUR, busy, DAY)).toEqual({
      start: 660,
      end: 720,
      moved: true,
    });
  });
  describe('1시간이 안 되는 빈칸', () => {
    // 09:45~10:15(585~615)이 차 있어 09:00~09:45(540~585)는 45분뿐이다
    const busy = [
      { start: 585, end: 615 },
      { start: 645, end: 720 },
    ];

    it('손끝 아래 빈칸이 짧으면 그 칸에 맞춰 길이를 줄여 놓는다', () => {
      expect(findDropSlot(555, HOUR, busy, DAY)).toEqual({
        start: 540,
        end: 585,
        moved: true,
      });
    });

    it('빈칸의 시작에 정확히 놓으면 그 자리에서 길이만 줄어든다', () => {
      expect(findDropSlot(540, HOUR, busy, DAY)).toEqual({
        start: 540,
        end: 585,
        moved: false,
      });
    });

    it('두 장소 사이의 30분 틈에도 놓는다', () => {
      // 10:15~10:45(615~645)
      expect(findDropSlot(615, HOUR, busy, DAY)).toEqual({
        start: 615,
        end: 645,
        moved: false,
      });
    });

    it('15분보다 좁은 틈은 쓰지 않는다', () => {
      const tight = [
        { start: 540, end: 600 },
        { start: 610, end: 700 },
      ];
      // 10:00~10:10 틈(10분)은 건너뛰고 다음 빈칸의 첫 눈금으로 간다
      const slot = findDropSlot(600, HOUR, tight, DAY);
      expect(slot?.start).toBe(705);
      expect(slot?.end).toBe(765);
    });

    it('빈칸이 전혀 없으면 여전히 포기한다', () => {
      expect(findDropSlot(600, HOUR, [{ start: 540, end: 1200 }], DAY)).toBeNull();
    });

    it('온전히 놓이는 곳은 길이를 줄이지 않는다', () => {
      expect(findDropSlot(720, HOUR, busy, DAY)).toEqual({
        start: 720,
        end: 780,
        moved: false,
      });
    });
  });

  it('이웃이 눈금 사이에서 끝나면 겹치지 않는 다음 눈금에 놓는다', () => {
    const busy = [
      { start: 540, end: 605 },
      { start: 700, end: 1200 },
    ];
    expect(findDropSlot(600, HOUR, busy, DAY)).toEqual({
      start: 615,
      end: 675,
      moved: true,
    });
  });
});

describe('listDropSlots', () => {
  const starts = (busy: { start: number; end: number }[]) =>
    listDropSlots(HOUR, busy, DAY).map(s => [s.start, s.end, s.isGapStart]);

  it('빈칸 맨 앞과 그 뒤 정각들을 준다', () => {
    expect(starts([{ start: 540, end: 980 }])).toEqual([
      [990, 1050, true],
      [1020, 1080, false],
      [1080, 1140, false],
      [1140, 1200, false],
    ]);
  });

  it('빈칸이 짧으면 그만큼만 잡는다', () => {
    const busy = [
      { start: 540, end: 660 },
      { start: 675, end: 1200 },
    ];
    expect(starts(busy)).toEqual([[660, 675, true]]);
  });

  it('빈 시간이 없으면 비어 있다', () => {
    expect(starts([{ start: 540, end: 1195 }])).toEqual([]);
  });
});
