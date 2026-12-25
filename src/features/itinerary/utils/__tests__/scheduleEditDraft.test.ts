import {
  applyPeriodDraft,
  getDayTimeError,
  getRemovedPlaces,
  getSaveLabel,
  PeriodDay,
} from '../scheduleEditDraft';
import { formatDateLocal } from '../../../../utils/timeUtils';

const day = (date: number, placeCount = 0): PeriodDay => ({
  date: new Date(2027, 0, date),
  startTime: '09:00:00',
  endTime: '20:00:00',
  places: Array.from({ length: placeCount }, (_, id) => ({ id })),
});

const INITIAL = [day(6), day(7, 3), day(8), day(9, 3)];
const NONE = { shift: 0, count: 4, times: {} };
const TIMES = { startTime: '10:00:00', endTime: '20:00:00' };

describe('applyPeriodDraft', () => {
  it('출발일을 옮기면 일수와 장소는 두고 날짜만 옮긴다', () => {
    const days = applyPeriodDraft(INITIAL, { ...NONE, shift: 28 });
    expect(days.map(d => formatDateLocal(d.date))).toEqual([
      '2027-02-03',
      '2027-02-04',
      '2027-02-05',
      '2027-02-06',
    ]);
    expect(days.map(d => d.places)).toEqual(INITIAL.map(d => d.places));
  });

  it('비어 있는 날이 끼어 있어도 간격을 지킨다', () => {
    const days = applyPeriodDraft([day(6), day(9)], {
      shift: -1,
      count: 2,
      times: {},
    });
    expect(days.map(d => d.date.getDate())).toEqual([5, 8]);
  });

  it('늘어난 날은 다음 날짜와 마지막 날의 시간을 쓴다', () => {
    const days = applyPeriodDraft(INITIAL, {
      ...NONE,
      count: 5,
      times: { 3: TIMES },
    });
    expect(days[4]).toMatchObject({ ...TIMES, places: [] });
    expect(days[4].date.getDate()).toBe(10);
  });
});

describe('getSaveLabel', () => {
  it.each([
    [NONE, '변경 저장'],
    [{ ...NONE, shift: 7 }, '1월 13일 출발로 변경'],
    [{ ...NONE, count: 3 }, '2박 3일로 변경'],
    [{ ...NONE, count: 1 }, '당일치기로 변경'],
    [{ ...NONE, times: { 0: TIMES } }, '하루 시간 변경'],
    [{ ...NONE, shift: 7, count: 3 }, '변경 저장'],
  ])('%j → %s', (draft, label) => {
    expect(getSaveLabel(INITIAL, draft)).toBe(label);
  });

  it('사라진 날의 시간만 바꾼 것은 시간 변경으로 치지 않는다', () => {
    expect(
      getSaveLabel(INITIAL, { ...NONE, count: 3, times: { 3: TIMES } }),
    ).toBe('2박 3일로 변경');
  });
});

describe('getRemovedPlaces', () => {
  it('사라지는 날에 장소가 없으면 null이다', () => {
    expect(getRemovedPlaces(INITIAL, 4)).toBeNull();
    expect(getRemovedPlaces([day(6), day(7)], 1)).toBeNull();
  });

  it('장소가 있는 날과 개수를 알려 준다', () => {
    expect(getRemovedPlaces(INITIAL, 3)).toEqual({
      label: '4일차',
      placeCount: 3,
    });
    expect(getRemovedPlaces(INITIAL, 1)).toEqual({
      label: '2~4일차',
      placeCount: 6,
    });
  });
});

describe('getDayTimeError', () => {
  const check = (startTime: string, endTime: string) =>
    getDayTimeError(1, { startTime, endTime })?.message ?? null;

  it('순서가 틀리거나 한 시간이 안 되면 막는다', () => {
    expect(check('21:00:00', '20:00:00')).toContain('종료 시간은');
    expect(check('09:00:00', '09:30:00')).toContain('1시간 이상');
    expect(check('09:00:00', '10:00:00')).toBeNull();
  });

  it('하루 끝은 24:00으로 센다', () => {
    expect(check('23:00:00', '23:59:00')).toBeNull();
  });
});
