import { dayLabel, isSameDay, roomTime } from '../chatTime';

// 시간대 표시가 없는 값은 기기 시각으로 읽는다.
const NOW = new Date('2026-12-26T10:00:00');

describe('roomTime', () => {
  it.each([
    ['2026-12-26T09:59:40', '방금'],
    ['2026-12-26T09:30:00', '30분 전'],
    ['2026-12-26T01:00:00', '9시간 전'],
    ['2026-12-25T23:00:00', '어제'],
    ['2026-12-24T23:59:00', '12.24'],
    ['2025-12-18T10:00:00', '2025.12.18'],
    ['잘못된 값', ''],
  ])('%s → %s', (iso, expected) => {
    expect(roomTime(iso, NOW)).toBe(expected);
  });
});

describe('dayLabel', () => {
  it('올해는 월·일·요일만, 지난해는 연도까지 쓴다', () => {
    expect(dayLabel('2026-12-18T10:12:00', NOW)).toBe('12월 18일 금요일');
    expect(dayLabel('2025-12-18T10:12:00', NOW)).toBe(
      '2025년 12월 18일 목요일',
    );
  });

  it('자정을 넘기면 다른 날로 본다', () => {
    expect(isSameDay('2026-12-18T23:59:00', '2026-12-19T00:01:00')).toBe(false);
    expect(isSameDay('2026-12-18T00:01:00', '2026-12-18T23:59:00')).toBe(true);
  });
});
