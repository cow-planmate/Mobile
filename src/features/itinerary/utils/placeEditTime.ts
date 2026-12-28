import {
  resolveConflictsAndSort,
  timeToMinutes,
  type ConflictableItem,
} from '../../../utils/timeUtils';

const DAY = 24 * 60;
/** 종료가 이 시각까지면 밤을 넘기는 일정으로 본다. 그 뒤는 잘못 고른 것으로 본다. */
const OVERNIGHT_LIMIT = 6 * 60;

/** `09:05`. minutesToTime은 15분 단위로 맞추므로 여기서는 쓰지 않는다. */
export const toClock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(
    minutes % 60,
  ).padStart(2, '0')}`;

/** 마치는 시간의 00:00은 다음 날이 아니라 그날의 끝(24:00)이다. */
export const toEndMinutes = (time: string) => timeToMinutes(time) || DAY;

/** 자정을 넘겨 다음 날 새벽에 끝나는 시간인지. */
export const isOvernight = (start: number, end: number) =>
  end < start && end <= OVERNIGHT_LIMIT;

/** 머무는 시간(분). 순서가 뒤바뀐 시간이면 null. */
export const getStayMinutes = (start: number, end: number): number | null => {
  if (end > start) return end - start;
  return isOvernight(start, end) ? end + DAY - start : null;
};

/** 시작을 옮길 때 머무는 시간을 지키도록 함께 옮긴 종료 시각. */
export const moveEndWithStart = (
  start: number,
  end: number,
  nextStart: number,
  hasNextDay: boolean,
): number => {
  const stay = getStayMinutes(start, end);
  if (stay === null) return end;
  const nextEnd = nextStart + stay;
  if (nextEnd <= DAY) return nextEnd;
  // 새벽까지 이어질 수 없으면 그날의 끝에서 멈춘다.
  return hasNextDay && nextEnd - DAY <= OVERNIGHT_LIMIT ? nextEnd - DAY : DAY;
};

/**
 * 하루 범위 안으로 당긴 시간. 지속 시간부터 범위 안으로 줄인 뒤 시작을 옮겨야
 * 한쪽을 맞추다 반대쪽이 다시 벗어나지 않는다.
 */
export const fitToDay = (
  start: number,
  end: number,
  dayStart: number,
  dayEnd: number,
) => {
  const stay = Math.max(0, Math.min(end - start, dayEnd - dayStart));
  const fitted = Math.max(dayStart, Math.min(start, dayEnd - stay));
  return { start: fitted, end: fitted + stay };
};

/**
 * 이 시간으로 저장했을 때 실제로 놓이는 시간(placed)과 시간이 함께 바뀌는 다른 장소들(shifted).
 * 앞에 자리가 없으면 placed가 고른 시간보다 늦어지고, 뒤에 자리가 없으면 일찍 끝난다.
 * 저장할 때와 같은 규칙으로 계산해 안내와 결과가 어긋나지 않게 한다.
 */
export const previewSave = <T extends ConflictableItem>(
  places: T[],
  placeId: string,
  start: number,
  end: number,
  dayEnd: number,
  dayStart: number,
): { placed: { start: number; end: number }; shifted: T[] } => {
  const before = new Map(places.map(p => [p.id, p]));
  const resolved = resolveConflictsAndSort(
    places.map(p =>
      p.id === placeId
        ? { ...p, startTime: toClock(start), endTime: toClock(end) }
        : p,
    ),
    placeId,
    dayEnd,
    dayStart,
  );
  const self = resolved.find(p => p.id === placeId);
  return {
    placed: self
      ? {
          start: timeToMinutes(self.startTime),
          end: toEndMinutes(self.endTime),
        }
      : { start, end },
    shifted: resolved.filter(p => {
      const prev = before.get(p.id);
      return (
        p.id !== placeId &&
        (prev?.startTime !== p.startTime || prev?.endTime !== p.endTime)
      );
    }),
  };
};
