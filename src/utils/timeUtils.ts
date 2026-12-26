
export const DEFAULT_DAY_START = '09:00:00';
export const DEFAULT_DAY_END = '20:00:00';

export const timeToMinutes = (time: string) => {
  if (!time || typeof time !== 'string' || !time.includes(':')) {
    return 0;
  }
  const [hours, minutes] = time.split(':').map(Number);
  // 여기서 NaN을 흘리면 이후 시간 계산이 전부 NaN이 되고 'NaN:NaN'이 그대로
  // 저장·동기화된다. 파싱되지 않는 값은 없는 값과 같게 취급한다.
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0;
  }
  return hours * 60 + minutes;
};

export const timeToDate = (time: string) => {
  // 24:00은 setHours에서 다음 날 00:00이 되어 시간 선택기에 엉뚱한 값이 뜬다.
  const totalMinutes = Math.min(timeToMinutes(time), 23 * 60 + 59);
  const date = new Date();
  date.setHours(Math.floor(totalMinutes / 60), totalMinutes % 60, 0, 0);
  return date;
};

export const formatDateLocal = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseLocalDate = (value?: string | null): Date => {
  const [year, month, day] = String(value || '').split('-').map(Number);
  if (!year || !month || !day) return new Date(NaN);
  return new Date(year, month - 1, day);
};

// 아래 셋은 화면 표시 전용이다. 계산·서버 전송에는 하이픈 형식인
// formatDateLocal을 그대로 쓴다. 표시용 포맷터가 없어 화면마다 제각각
// 조합하던 것을 여기로 모은다.
const toDate = (value: Date | string | null | undefined): Date | null => {
  if (!value) return null;
  const date = typeof value === 'string' ? parseLocalDate(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
};

/** `2026.08.22` */
export const formatDateDot = (value: Date | string | null | undefined): string => {
  const date = toDate(value);
  if (!date) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
};

/** `08.22` — 일차 탭처럼 연도가 필요 없는 자리 */
export const formatMonthDayDot = (
  value: Date | string | null | undefined,
): string => {
  const date = toDate(value);
  if (!date) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}.${day}`;
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** `08.22(토)` — 요일까지 필요한 일차 탭 */
export const formatMonthDayWeekday = (
  value: Date | string | null | undefined,
): string => {
  const date = toDate(value);
  if (!date) return '';
  return `${formatMonthDayDot(date)}(${WEEKDAYS[date.getDay()]})`;
};

/** `8.22(토)` — 앞자리 0 없이 짧게 써서 일차 탭이 한 화면에 더 보이게 한다 */
export const formatShortMonthDayWeekday = (
  value: Date | string | null | undefined,
): string => {
  const date = toDate(value);
  if (!date) return '';
  return `${date.getMonth() + 1}.${date.getDate()}(${WEEKDAYS[date.getDay()]})`;
};

/** `2026.08.22 ~ 2026.08.25` — 같은 날이거나 한쪽만 있으면 날짜 하나만 */
export const formatPeriod = (
  start: Date | string | null | undefined,
  end?: Date | string | null,
): string => {
  const startText = formatDateDot(start);
  const endText = formatDateDot(end);
  if (!startText) return endText;
  if (!endText || startText === endText) return startText;
  return `${startText} ~ ${endText}`;
};

/**
 * 앱이 하루 끝을 부르는 이름. 서버는 LocalTime이라 24:00을 받지 못하므로
 * 보낼 때는 {@link DAY_END_WIRE}로 바꾸고, 받을 때는 다시 이 값으로 되돌린다.
 */
export const DAY_END_DISPLAY = '24:00';
export const DAY_END_WIRE = '23:59:00';

/** `09:00:00` / `09:00` 어느 쪽이 와도 `09:00`. 하루 끝(23:59)은 `24:00` */
export const normalizeTime = (time?: string | null): string => {
  const hhmm = (time || '').substring(0, 5);
  return hhmm === '23:59' ? DAY_END_DISPLAY : hhmm;
};

/** 서버로 보내는 `HH:MM:SS`. 서버가 받지 못하는 24:00만 23:59:00으로 바꾼다. */
export const toWireTime = (time: string): string => {
  const hhmm = time.substring(0, 5);
  if (hhmm === DAY_END_DISPLAY) return DAY_END_WIRE;
  return time.length === 5 ? `${time}:00` : time;
};

/** 서버가 준 `HH:MM:SS`를 앱에서 계산할 값으로 바꾼다. 하루 끝(23:59)만 24:00:00이 된다. */
export const fromWireTime = (time: string): string =>
  time.substring(0, 5) === '23:59' ? `${DAY_END_DISPLAY}:00` : time;

// toLocaleTimeString은 엔진의 ICU 구현에 따라 'HH:mm'이 아닌 형식을 내줄 수
// 있고, 그 결과가 timeToMinutes로 들어가면 NaN이 되어 시간이 통째로 깨진다.
// 화면 표시가 아니라 계산에 쓰이는 값이므로 직접 조합한다.
export const dateToTime = (date: Date) => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// 하루 끝은 24:00(1440분)까지 표시한다. 15분 단위 눈금이 23:45에서 끊기면 어색하다.
export const MAX_MINUTES_IN_DAY = 24 * 60;

export const minutesToTime = (totalMinutes: number) => {
  const snappedMinutes = Math.min(
    Math.max(Math.round(totalMinutes / 15) * 15, 0),
    MAX_MINUTES_IN_DAY,
  );
  const hours = Math.floor(snappedMinutes / 60);
  const minutes = snappedMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}`;
};

export interface ConflictableItem {
  id: string;
  startTime: string;
  endTime: string;
  [key: string]: any;
}

export const resolveConflictsAndSort = <T extends ConflictableItem>(
  places: T[],
  anchorItemId: string | null = null,
  maxEndMinutesOverride?: number,
): T[] => {

  const MAX_END_MINUTES = Math.min(
    maxEndMinutesOverride ?? MAX_MINUTES_IN_DAY,
    MAX_MINUTES_IN_DAY,
  );

  const originals = new Map(places.map(p => [p.id, p]));
  const sortedPlaces = places.map(p => ({ ...p })).sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );

  const preserveUnchanged = (result: T[]): T[] =>
    result.map(p => {
      const original = originals.get(p.id);
      return original &&
        original.startTime === p.startTime &&
        original.endTime === p.endTime
        ? original
        : p;
    });

  const anchorIndex = anchorItemId
    ? sortedPlaces.findIndex(p => p.id === anchorItemId)
    : -1;

  if (anchorIndex === -1) {
    for (let i = 1; i < sortedPlaces.length; i++) {
      const prev = sortedPlaces[i - 1];
      const curr = sortedPlaces[i];
      const prevEndTime = timeToMinutes(prev.endTime);
      const currStartTime = timeToMinutes(curr.startTime);

      if (currStartTime < prevEndTime) {
        const currDuration =
          timeToMinutes(curr.endTime) - timeToMinutes(curr.startTime);
        const newStart = Math.min(prevEndTime, MAX_END_MINUTES - 15);
        const newEnd = Math.min(newStart + currDuration, MAX_END_MINUTES);
        curr.startTime = minutesToTime(newStart);
        curr.endTime = minutesToTime(Math.max(newEnd, newStart + 15));
      }
    }
    return preserveUnchanged(sortedPlaces);
  }

  const anchor = sortedPlaces[anchorIndex];
  const anchorStart = timeToMinutes(anchor.startTime);
  const anchorEnd = timeToMinutes(anchor.endTime);

  let lastEndTime = anchorEnd;
  for (let i = anchorIndex + 1; i < sortedPlaces.length; i++) {
    const curr = sortedPlaces[i];
    const currStart = timeToMinutes(curr.startTime);

    if (currStart < lastEndTime) {
      const currDuration = timeToMinutes(curr.endTime) - currStart;
      const newStart = Math.min(lastEndTime, MAX_END_MINUTES - 15);
      const newEnd = Math.min(newStart + currDuration, MAX_END_MINUTES);
      curr.startTime = minutesToTime(newStart);
      curr.endTime = minutesToTime(Math.max(newEnd, newStart + 15));
      lastEndTime = Math.max(newEnd, newStart + 15);
    } else {
      lastEndTime = timeToMinutes(curr.endTime);
    }
  }

  let lastStartTime = anchorStart;
  for (let i = anchorIndex - 1; i >= 0; i--) {
    const curr = sortedPlaces[i];
    const currEnd = timeToMinutes(curr.endTime);

    if (currEnd > lastStartTime) {
      const currDuration = currEnd - timeToMinutes(curr.startTime);

      const newStart = Math.max(lastStartTime - currDuration, 0);
      const newEnd = Math.max(lastStartTime, newStart + 15);
      curr.startTime = minutesToTime(newStart);
      curr.endTime = minutesToTime(newEnd);
      lastStartTime = timeToMinutes(curr.startTime);
    } else {
      lastStartTime = timeToMinutes(curr.startTime);
    }
  }

  return preserveUnchanged(sortedPlaces);
};
