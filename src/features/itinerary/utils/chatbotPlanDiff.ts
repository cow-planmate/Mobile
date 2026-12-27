import type { ChatbotPlan, ChatbotPlanBlock } from '../../../api/chatbot';
import {
  formatShortMonthDayWeekday,
  normalizeTime,
} from '../../../utils/timeUtils';
import type { Day } from '../contexts/ItineraryContext';
import { coverPlaces } from './scheduleEditDraft';

export type PlaceChangeKind = 'added' | 'retimed' | 'removed';

export interface PlaceChange {
  key: string;
  kind: PlaceChangeKind;
  name: string;
  time: string;
  /** 시간이 바뀐 장소의 원래 시간. */
  oldTime?: string;
  placeId?: string;
  address?: string;
}

export interface DayChange {
  date: string;
  dayNumber: number;
  dateLabel: string;
  /** 날이 생기거나 빠지거나 하루 시간이 바뀌면 그 내용. */
  note?: string;
  places: PlaceChange[];
}

export interface PlanDiff {
  days: DayChange[];
  /** 바뀌는 장소 수. */
  changed: number;
  /** 그대로 남는 장소 수. */
  same: number;
}

type CurrentDay = Pick<
  Day,
  'date' | 'dayNumber' | 'startTime' | 'endTime' | 'places'
>;

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;

const labelOf = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return year ? formatShortMonthDayWeekday(new Date(year, month - 1, day)) : '';
};

const rangeOf = (start?: string | null, end?: string | null) => {
  if (!start) return '시간 미정';
  return end
    ? `${normalizeTime(start)} ~ ${normalizeTime(end)}`
    : normalizeTime(start);
};

/**
 * AI 제안이 지금 일정에서 무엇을 바꾸는지 가려낸다.
 *
 * 제안에는 일정 전체가 담겨 오고, 거기 없는 장소는 반영할 때 지워진다. 제안만
 * 늘어놓으면 무엇이 빠지는지 보이지 않으므로 지금 일정과 맞대어 본다.
 * 다른 날로 옮긴 장소와 다른 곳으로 바뀐 자리는 한쪽에서 빠지고 한쪽에 추가된다.
 */
export const diffChatbotPlan = (
  current: CurrentDay[],
  plan: ChatbotPlan,
): PlanDiff => {
  const blocks = plan.placeBlocks ?? [];
  const timetables = (plan.timetables ?? []).filter(table => !!table.date);
  const currentByDate = new Map(current.map(day => [dateKey(day.date), day]));
  const nextDates = [
    ...new Set([
      ...timetables.map(table => (table.date ?? '').slice(0, 10)),
      ...blocks.map(block => (block.date ?? '').slice(0, 10)),
    ]),
  ].sort();

  const changes = new Map<string, DayChange>();
  const dayOf = (date: string) => {
    const found = changes.get(date);
    if (found) return found;
    const day: DayChange = {
      date,
      dayNumber:
        currentByDate.get(date)?.dayNumber ?? nextDates.indexOf(date) + 1,
      dateLabel: labelOf(date),
      places: [],
    };
    changes.set(date, day);
    return day;
  };

  const saved = current.flatMap(day =>
    day.places.map(place => ({ date: dateKey(day.date), place })),
  );
  const kept = new Set<string>();
  let same = 0;

  const add = (block: ChatbotPlanBlock, index: number) =>
    dayOf((block.date ?? '').slice(0, 10)).places.push({
      key: `added-${index}`,
      kind: 'added',
      name: block.placeName ?? '장소',
      time: rangeOf(block.blockStartTime, block.blockEndTime),
      placeId: block.placeId ? String(block.placeId) : undefined,
      address: block.placeAddress ?? undefined,
    });

  blocks.forEach((block, index) => {
    const date = (block.date ?? '').slice(0, 10);
    const match = saved.find(
      item => block.blockId != null && item.place.id === String(block.blockId),
    );
    const isReplaced =
      !!match?.place.placeRefId &&
      !!block.placeId &&
      match.place.placeRefId !== String(block.placeId);
    if (!match || match.date !== date || isReplaced) {
      add(block, index);
      return;
    }

    kept.add(match.place.id);
    const time = rangeOf(block.blockStartTime, block.blockEndTime);
    const oldTime = rangeOf(match.place.startTime, match.place.endTime);
    if (time === oldTime) {
      same += 1;
      return;
    }
    dayOf(date).places.push({
      key: `retimed-${match.place.id}`,
      kind: 'retimed',
      name: block.placeName ?? match.place.name,
      time,
      oldTime,
      placeId: match.place.placeRefId || undefined,
      address: match.place.address,
    });
  });

  saved.forEach(({ date, place }) => {
    if (kept.has(place.id)) return;
    dayOf(date).places.push({
      key: `removed-${place.id}`,
      kind: 'removed',
      name: place.name,
      time: rangeOf(place.startTime, place.endTime),
      placeId: place.placeRefId || undefined,
      address: place.address,
    });
  });

  // 날짜 정보가 없는 제안으로는 날이 빠졌는지 알 수 없다.
  if (timetables.length > 0) {
    timetables.forEach(table => {
      const date = (table.date ?? '').slice(0, 10);
      const day = currentByDate.get(date);
      if (!day) {
        dayOf(date).note = '새로 생기는 날이에요.';
        return;
      }
      if (!table.timeTableStartTime || !day.startTime) return;
      // 화면의 하루는 담긴 장소를 모두 품게 넓혀 둔 것이라 양쪽을 같은 기준으로 맞댄다.
      const covered = (start: string, end: string, places: any[]) => {
        const times = coverPlaces({ startTime: start, endTime: end }, places);
        return rangeOf(times.startTime, times.endTime);
      };
      const before = covered(day.startTime, day.endTime ?? '', day.places);
      const after = covered(
        table.timeTableStartTime,
        table.timeTableEndTime ?? '',
        blocks
          .filter(block => (block.date ?? '').slice(0, 10) === date)
          .map(block => ({
            startTime: block.blockStartTime ?? table.timeTableStartTime,
            endTime: block.blockEndTime ?? table.timeTableEndTime,
          })),
      );
      if (before !== after) dayOf(date).note = `하루 시간 ${before} → ${after}`;
    });
    currentByDate.forEach((_, date) => {
      if (!nextDates.includes(date))
        dayOf(date).note = '일정에서 빠지는 날이에요.';
    });
  }

  const days = [...changes.values()].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  days.forEach(day => day.places.sort((a, b) => a.time.localeCompare(b.time)));
  return {
    days,
    changed: days.reduce((sum, day) => sum + day.places.length, 0),
    same,
  };
};

const scopeOf = ({ days }: PlanDiff) =>
  days.length === 1 ? `${days[0].dayNumber}일차` : `${days.length}일`;

/** 제안 카드의 제목. */
export const diffTitle = (diff: PlanDiff) => {
  if (diff.days.length === 0) return '지금 일정과 같아요';
  if (diff.changed === 0) return `${scopeOf(diff)} 일정이 바뀌어요`;
  return diff.days.length === 1
    ? `${scopeOf(diff)}에서 ${diff.changed}곳이 바뀌어요`
    : `${scopeOf(diff)}에 걸쳐 ${diff.changed}곳이 바뀌어요`;
};

/** 접어 둔 제안 옆에 적는 짧은 말. */
export const diffSummary = (diff: PlanDiff) => {
  if (diff.days.length === 0) return '바뀐 곳 없음';
  return diff.changed === 0
    ? scopeOf(diff)
    : `${scopeOf(diff)} ${diff.changed}곳`;
};
