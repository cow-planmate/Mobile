import {
  resolveConflictsAndSort,
  getDragStops,
  minutesToTime,
  toWireTime,
  normalizeTime,
  timeToMinutes,
  formatDateLocal,
  formatShortMonthDayWeekday,
  dateToTime,
  DEFAULT_DAY_START,
  DEFAULT_DAY_END,
} from '../timeUtils';

describe('resolveConflictsAndSort', () => {
  it('should sort places by start time when there are no overlaps', () => {
    const places = [
      { id: '2', startTime: '11:00', endTime: '12:00' },
      { id: '1', startTime: '09:00', endTime: '10:00' },
    ];

    const result = resolveConflictsAndSort(places);
    expect(result.map(p => p.id)).toEqual(['1', '2']);
    expect(result[0].startTime).toBe('09:00');
    expect(result[1].startTime).toBe('11:00');
  });

  it('should push subsequent items forward when overlaps occur (no anchor)', () => {
    const places = [
      { id: '1', startTime: '09:00', endTime: '10:00' },
      { id: '2', startTime: '09:30', endTime: '11:00' }, 
    ];

    const result = resolveConflictsAndSort(places);
    expect(result[0].id).toBe('1');
    expect(result[0].startTime).toBe('09:00');
    expect(result[0].endTime).toBe('10:00');

    expect(result[1].id).toBe('2');
    expect(result[1].startTime).toBe('10:00'); 
    expect(result[1].endTime).toBe('11:30');   
  });

  it('should keep anchor item fixed and push others backward/forward', () => {
    const places = [
      { id: '1', startTime: '09:00', endTime: '10:00' },
      { id: '2', startTime: '09:30', endTime: '10:30' }, 
      { id: '3', startTime: '10:00', endTime: '11:00' },
    ];

    const result = resolveConflictsAndSort(places, '2');

    const anchor = result.find(p => p.id === '2')!;
    expect(anchor.startTime).toBe('09:30');
    expect(anchor.endTime).toBe('10:30');

    const after = result.find(p => p.id === '3')!;
    expect(after.startTime).toBe('10:30');
    expect(after.endTime).toBe('11:30');

    const before = result.find(p => p.id === '1')!;
    expect(before.endTime).toBe('09:30');
    expect(before.startTime).toBe('08:30');
  });

  it('역방향으로 밀어낼 때 0시 이전으로 넘어가지 않는다', () => {

    const places = [
      { id: '1', startTime: '00:00', endTime: '06:00' },
      { id: '2', startTime: '00:30', endTime: '02:00' },
      { id: '3', startTime: '01:00', endTime: '02:00' },
    ];

    const result = resolveConflictsAndSort(places, '3');

    result.forEach(p => {
      expect(p.startTime).toMatch(/^\d{2}:\d{2}$/);
      expect(p.endTime).toMatch(/^\d{2}:\d{2}$/);
      expect(timeToMinutes(p.startTime)).toBeGreaterThanOrEqual(0);
      expect(timeToMinutes(p.endTime)).toBeGreaterThanOrEqual(0);
    });
  });

  it('하루 종료 상한이 24:00이면 24:00까지 밀 수 있다', () => {
    const places = [
      { id: '1', startTime: '22:00', endTime: '23:00' },
      { id: '2', startTime: '22:30', endTime: '23:59' },
    ];

    const result = resolveConflictsAndSort(places, '1', 24 * 60);

    const pushed = result.find(p => p.id === '2')!;
    expect(timeToMinutes(pushed.endTime)).toBeLessThanOrEqual(24 * 60);
  });
});

describe('하루 시작보다 앞으로 밀리지 않는다', () => {
  const DAY_START = 9 * 60;
  const places = [
    { id: 'a', startTime: '09:00', endTime: '10:00' },
    { id: 'b', startTime: '10:00', endTime: '11:00' },
    { id: 'c', startTime: '11:15', endTime: '12:15' },
  ];
  const place = (id: string, startTime: string, endTime: string) =>
    resolveConflictsAndSort(
      places.map(p => (p.id === id ? { ...p, startTime, endTime } : p)),
      id,
      24 * 60,
      DAY_START,
    ).map(p => `${p.id} ${p.startTime}~${p.endTime}`);

  it('앞에 자리가 없으면 옮긴 장소가 앞 장소들 뒤에 선다', () => {
    expect(place('c', '10:45', '11:45')).toEqual([
      'a 09:00~10:00',
      'b 10:00~11:00',
      'c 11:00~12:00',
    ]);
  });

  it('첫 장소와 같은 시각에 놓으면 맨 앞이 되고 나머지가 뒤로 밀린다', () => {
    expect(place('c', '09:00', '10:00')).toEqual([
      'c 09:00~10:00',
      'a 10:00~11:00',
      'b 11:00~12:00',
    ]);
  });

  it('앞에 자리가 있으면 예전처럼 앞으로 밀린다', () => {
    const result = resolveConflictsAndSort(
      [
        { id: 'a', startTime: '09:30', endTime: '10:30' },
        { id: 'c', startTime: '10:15', endTime: '11:15' },
      ],
      'c',
      24 * 60,
      DAY_START,
    );
    expect(result[0]).toMatchObject({ startTime: '09:15', endTime: '10:15' });
  });

  it('이미 하루 시작보다 앞에 있던 장소는 그대로 둔다', () => {
    const early = [
      { id: 'a', startTime: '08:00', endTime: '09:00' },
      { id: 'c', startTime: '09:00', endTime: '10:00' },
    ];
    expect(resolveConflictsAndSort(early, 'c', 24 * 60, DAY_START)).toEqual(
      early,
    );
  });

  it('끌 때 멈출 곳을 알려 준다', () => {
    expect(getDragStops(places, 'c', DAY_START, 20 * 60)).toEqual({
      stops: [
        { from: 540, to: 600 },
        { from: 600, to: 660 },
      ],
      minStart: 660,
      maxEnd: 1200,
    });
    // 뒤에 두 곳이 있으면 15분씩 남긴 19:30까지만 늘어난다.
    expect(getDragStops(places, 'a', DAY_START, 20 * 60)).toMatchObject({
      minStart: 540,
      maxEnd: 1170,
    });
  });
});

describe('하루 끝에 자리가 모자랄 때', () => {
  const extend = (endTime: string) =>
    resolveConflictsAndSort(
      [
        { id: 'a', startTime: '09:00', endTime },
        { id: 'b', startTime: '10:00', endTime: '11:00' },
        { id: 'c', startTime: '11:15', endTime: '12:15' },
        { id: 'd', startTime: '12:15', endTime: '13:15' },
      ],
      'a',
      20 * 60,
      9 * 60,
    ).map(p => `${p.id} ${p.startTime}~${p.endTime}`);

  it('밀린 장소들이 겹치지 않고 15분씩은 차례로 들어간다', () => {
    expect(extend('19:00')).toEqual([
      'a 09:00~19:00',
      'b 19:00~19:30',
      'c 19:30~19:45',
      'd 19:45~20:00',
    ]);
  });

  it('뒤 장소가 들어갈 자리가 없으면 늘린 장소를 그 앞에서 멈춘다', () => {
    expect(extend('20:00')).toEqual([
      'a 09:00~19:15',
      'b 19:15~19:30',
      'c 19:30~19:45',
      'd 19:45~20:00',
    ]);
  });

  it('같은 시각에 놓아 뒤가 모자라면 있던 장소가 앞으로 비켜난다', () => {
    const move = (firstEnd: string) =>
      resolveConflictsAndSort(
        [
          { id: 'a', startTime: '09:00', endTime: firstEnd },
          { id: 'b', startTime: '19:00', endTime: '20:00' },
          { id: 'c', startTime: '19:00', endTime: '20:00' },
        ],
        'b',
        20 * 60,
        9 * 60,
      ).map(p => `${p.id} ${p.startTime}~${p.endTime}`);

    expect(move('10:00')).toEqual([
      'a 09:00~10:00',
      'c 18:00~19:00',
      'b 19:00~20:00',
    ]);
    // 앞도 차 있으면 뒤에 15분을 남긴다.
    expect(move('19:00')).toEqual([
      'a 09:00~19:00',
      'b 19:00~19:45',
      'c 19:45~20:00',
    ]);
  });

  it('자리가 넉넉하면 머무는 시간을 줄이지 않는다', () => {
    expect(extend('17:00')).toEqual([
      'a 09:00~17:00',
      'b 17:00~18:00',
      'c 18:00~19:00',
      'd 19:00~20:00',
    ]);
  });
});

describe('5분 단위로 고른 시간', () => {
  const resolve = (startTime: string, endTime: string, id: string) =>
    resolveConflictsAndSort(
      [
        { id: 'a', startTime: '09:30', endTime: '10:30' },
        { id: 'b', startTime: '10:30', endTime: '11:30' },
      ].map(p => (p.id === id ? { ...p, startTime, endTime } : p)),
      id,
      20 * 60,
      9 * 60,
    ).map(p => `${p.id} ${p.startTime}~${p.endTime}`);

  it('뒤 장소는 앞 장소가 끝나는 시각부터 시작한다', () => {
    expect(resolve('09:30', '10:35', 'a')).toEqual([
      'a 09:30~10:35',
      'b 10:35~11:35',
    ]);
  });

  it('앞 장소는 뒤 장소가 시작하는 시각에 끝난다', () => {
    expect(resolve('10:25', '11:25', 'b')).toEqual([
      'a 09:25~10:25',
      'b 10:25~11:25',
    ]);
  });
});

describe('minutesToTime', () => {
  it('음수 입력을 00:00으로 클램프한다', () => {

    expect(minutesToTime(-30)).toBe('00:00');
    expect(minutesToTime(-1)).toBe('00:00');
  });

  it('24:00까지 표시하고 그 이상은 24:00으로 클램프한다', () => {
    expect(minutesToTime(1425)).toBe('23:45');
    expect(minutesToTime(1440)).toBe('24:00');
    expect(minutesToTime(2000)).toBe('24:00');
  });

  it('서버로 보낼 때 24:00은 23:59:00으로, 받을 때 23:59는 24:00으로 바꾼다', () => {
    expect(toWireTime('24:00')).toBe('23:59:00');
    expect(toWireTime('24:00:00')).toBe('23:59:00');
    expect(toWireTime('09:00')).toBe('09:00:00');
    expect(normalizeTime('23:59:00')).toBe('24:00');
    expect(normalizeTime('09:00:00')).toBe('09:00');
  });

  it('정상 범위는 15분 단위로 스냅한다', () => {
    expect(minutesToTime(540)).toBe('09:00');
    expect(minutesToTime(547)).toBe('09:00');
    expect(minutesToTime(553)).toBe('09:15');
  });

  it('출력은 항상 HH:mm 형식이다', () => {
    [-100, 0, 61, 719, 1439, 1440, 5000].forEach(m => {
      expect(minutesToTime(m)).toMatch(/^\d{2}:\d{2}$/);
    });
  });
});

describe('하루 운영시간 기본값', () => {
  it('그리드 폴백과 충돌 해결 상한이 같은 상수를 쓴다', () => {
    expect(DEFAULT_DAY_START).toBe('09:00:00');
    expect(DEFAULT_DAY_END).toBe('20:00:00');
  });

  it('기본 상한을 넘겨도 블록이 20:00을 넘지 않는다', () => {

    const places = [
      { id: '1', startTime: '18:00', endTime: '19:30' },
      { id: '2', startTime: '18:30', endTime: '20:00' },
      { id: '3', startTime: '19:00', endTime: '20:00' },
    ];

    const result = resolveConflictsAndSort(
      places,
      '1',
      timeToMinutes(DEFAULT_DAY_END),
    );

    result.forEach(p => {
      expect(timeToMinutes(p.endTime)).toBeLessThanOrEqual(
        timeToMinutes(DEFAULT_DAY_END),
      );
    });
  });
});

describe('formatDateLocal', () => {
  it('UTC가 아닌 로컬 기준으로 날짜를 만든다', () => {

    expect(formatDateLocal(new Date(2026, 7, 1, 0, 0, 0))).toBe('2026-08-01');
    expect(formatDateLocal(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05');
  });
});

describe('formatShortMonthDayWeekday', () => {
  it('월과 일 앞의 0을 빼고 요일을 붙인다', () => {
    expect(formatShortMonthDayWeekday(new Date(2026, 0, 6))).toBe('1.6(화)');
    expect(formatShortMonthDayWeekday(new Date(2026, 11, 22))).toBe(
      '12.22(화)',
    );
  });

  it('값이 없으면 빈 글자다', () => {
    expect(formatShortMonthDayWeekday(null)).toBe('');
  });
});

describe('dateToTime', () => {
  it('로케일과 무관하게 HH:mm으로 만든다', () => {
    expect(dateToTime(new Date(2026, 7, 1, 9, 5))).toBe('09:05');
    expect(dateToTime(new Date(2026, 7, 1, 0, 0))).toBe('00:00');
    expect(dateToTime(new Date(2026, 7, 1, 23, 45))).toBe('23:45');
  });

  it('결과를 timeToMinutes가 그대로 해석할 수 있다', () => {
    // 이 값은 화면 표시가 아니라 시간 계산에 바로 들어간다.
    expect(timeToMinutes(dateToTime(new Date(2026, 7, 1, 13, 30)))).toBe(810);
    expect(timeToMinutes(dateToTime(new Date(2026, 7, 1, 0, 15)))).toBe(15);
  });
});

describe('timeToMinutes', () => {
  it('정상 형식을 분으로 바꾼다', () => {
    expect(timeToMinutes('09:00')).toBe(540);
    expect(timeToMinutes('09:00:00')).toBe(540);
    expect(timeToMinutes('00:15')).toBe(15);
  });

  it('파싱되지 않는 값은 NaN을 흘리지 않고 0으로 처리한다', () => {
    // NaN이 새면 이후 계산이 전부 NaN이 되어 'NaN:NaN'이 저장된다.
    expect(timeToMinutes('09:00 AM')).toBe(0);
    expect(timeToMinutes('bad:val')).toBe(0);
    expect(timeToMinutes('')).toBe(0);
    expect(timeToMinutes(undefined as unknown as string)).toBe(0);
  });
});
