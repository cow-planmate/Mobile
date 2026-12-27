import { diffChatbotPlan, diffSummary, diffTitle } from '../chatbotPlanDiff';

const place = (id: string, startTime: string, endTime: string): any => ({
  id,
  name: `장소${id}`,
  placeRefId: `p${id}`,
  startTime,
  endTime,
});
const day = (date: number, places: any[] = []) => ({
  date: new Date(2026, 8, date),
  dayNumber: date - 19,
  startTime: '09:00:00',
  endTime: '20:00:00',
  places,
});
const table = (date: number, start = '09:00:00', end = '20:00:00') => ({
  date: `2026-09-${date}`,
  timeTableStartTime: start,
  timeTableEndTime: end,
});
const block = (id: number, date: number, start: string, end: string) => ({
  blockId: id,
  date: `2026-09-${date}`,
  placeId: `p${id}`,
  placeName: `장소${id}`,
  blockStartTime: start,
  blockEndTime: end,
});

describe('diffChatbotPlan', () => {
  it('장소가 없는 날이 있어도 일차 번호가 밀리지 않는다', () => {
    const diff = diffChatbotPlan([day(20), day(21), day(22)], {
      timetables: [table(20), table(21), table(22)],
      placeBlocks: [{ ...block(1, 22, '10:00', '11:00'), blockId: null }],
    });
    expect(diffTitle(diff)).toBe('3일차에서 1곳이 바뀌어요');
    expect(diffSummary(diff)).toBe('3일차 1곳');
  });

  it('다른 날로 옮긴 장소는 빠진 날과 들어간 날에 모두 적는다', () => {
    const diff = diffChatbotPlan(
      [day(20, [place('1', '10:00', '11:00')]), day(21)],
      {
        timetables: [table(20), table(21)],
        placeBlocks: [block(1, 21, '13:00:00', '14:00:00')],
      },
    );
    expect(diff.days.map(d => [d.dayNumber, d.places[0].kind])).toEqual([
      [1, 'removed'],
      [2, 'added'],
    ]);
  });

  it('같은 자리에 다른 장소가 오면 빠짐과 추가로 나눈다', () => {
    const diff = diffChatbotPlan([day(20, [place('1', '10:00', '11:00')])], {
      timetables: [table(20)],
      placeBlocks: [{ ...block(1, 20, '10:00', '11:00'), placeId: 'p9' }],
    });
    expect(diff.days[0].places.map(p => p.kind).sort()).toEqual([
      'added',
      'removed',
    ]);
  });

  it('하루 끝까지인 장소는 23:59로 와도 그대로로 본다', () => {
    const diff = diffChatbotPlan([day(20, [place('1', '22:00', '24:00')])], {
      timetables: [table(20)],
      placeBlocks: [block(1, 20, '22:00:00', '23:59:00')],
    });
    expect(diff).toEqual({ days: [], changed: 0, same: 1 });
    expect(diffTitle(diff)).toBe('지금 일정과 같아요');
  });

  it('생기고 빠지는 날과 바뀌는 하루 시간을 알린다', () => {
    const diff = diffChatbotPlan([day(20), day(21)], {
      timetables: [table(20, '08:00:00'), table(22)],
      placeBlocks: [],
    });
    expect(diff.days.map(d => d.note)).toEqual([
      '하루 시간 09:00 ~ 20:00 → 08:00 ~ 20:00',
      '일정에서 빠지는 날이에요.',
      '새로 생기는 날이에요.',
    ]);
    expect(diffTitle(diff)).toBe('3일 일정이 바뀌어요');
  });
});
