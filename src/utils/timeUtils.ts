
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

/** 눈금에 맞추지 않은 시각. 밀린 장소를 반올림하면 10:05에 끝나는 장소와 겹친다. */
export const toExactTime = (totalMinutes: number) => {
  const minutes = Math.min(
    Math.max(Math.round(totalMinutes), 0),
    MAX_MINUTES_IN_DAY,
  );
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(
    minutes % 60,
  ).padStart(2, '0')}`;
};

const getDuration = (place: ConflictableItem) =>
  timeToMinutes(place.endTime) - timeToMinutes(place.startTime);

/** 앞으로 밀 수 있는 한계(분). 이미 하루 시작보다 앞에 있는 장소가 있으면 그 자리까지 봐준다. */
const getStartFloor = (places: ConflictableItem[], dayStart: number) =>
  Math.min(dayStart, ...places.map(p => timeToMinutes(p.startTime)));

/**
 * 한 장소를 끌 때 멈춰야 하는 곳.
 *
 * 시작이 `from`과 `to` 사이에 오면 앞 장소들이 하루 시작보다 앞으로 밀린다.
 * 그 사이에서는 `to`에서 멈춘다. `minStart`는 위로 늘릴 수 있는 한계다.
 * `maxEnd`는 뒤 장소들이 15분씩 들어갈 자리를 남기고 아래로 늘릴 수 있는 한계다.
 */
export const getDragStops = (
  places: ConflictableItem[],
  placeId: string,
  dayStart: number,
  dayEnd: number,
) => {
  const target = places.find(p => p.id === placeId);
  const others = places
    .filter(p => p.id !== placeId)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const currentStart = target ? timeToMinutes(target.startTime) : dayStart;
  const stops: { from: number; to: number }[] = [];
  let filled = getStartFloor(others, dayStart);
  let minStart = filled;
  others.forEach(p => {
    const from = timeToMinutes(p.startTime);
    filled += getDuration(p);
    const to = Math.ceil(filled / 15) * 15;
    if (from < to) stops.push({ from, to });
    if (from < currentStart) minStart = to;
  });
  const followers = others.filter(
    p => timeToMinutes(p.startTime) >= currentStart,
  ).length;
  const currentEnd = target ? timeToMinutes(target.endTime) : dayEnd;
  return {
    stops,
    minStart: Math.min(minStart, currentStart),
    maxEnd: Math.max(dayEnd - 15 * followers, currentEnd),
  };
};

export const resolveConflictsAndSort = <T extends ConflictableItem>(
  places: T[],
  anchorItemId: string | null = null,
  maxEndMinutesOverride?: number,
  /** 하루 시작(분). 주면 앞 장소들이 이보다 앞으로 밀리지 않게 기준 장소를 뒤에 세운다. */
  minStartMinutes?: number,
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

  let anchorIndex = anchorItemId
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
        curr.startTime = toExactTime(newStart);
        curr.endTime = toExactTime(Math.max(newEnd, newStart + 15));
      }
    }
    return preserveUnchanged(sortedPlaces);
  }

  const anchor = sortedPlaces[anchorIndex];
  if (minStartMinutes !== undefined) {
    const floor = getStartFloor(
      sortedPlaces.filter(p => p !== anchor),
      minStartMinutes,
    );
    const roomBefore = (count: number) =>
      sortedPlaces
        .slice(0, count)
        .reduce((sum, p) => sum + getDuration(p), floor);
    const wantedStart = timeToMinutes(anchor.startTime);
    if (roomBefore(anchorIndex) > wantedStart) {
      // 같은 시각에 시작하는 장소는 앞으로 밀 자리가 없으니 뒤로 보낸다.
      while (
        anchorIndex > 0 &&
        timeToMinutes(sortedPlaces[anchorIndex - 1].startTime) === wantedStart
      ) {
        sortedPlaces[anchorIndex] = sortedPlaces[anchorIndex - 1];
        anchorIndex -= 1;
        sortedPlaces[anchorIndex] = anchor;
      }
      const start = Math.ceil(roomBefore(anchorIndex) / 15) * 15;
      if (start > wantedStart) {
        const end = Math.min(start + getDuration(anchor), MAX_END_MINUTES);
        anchor.startTime = toExactTime(start);
        anchor.endTime = toExactTime(Math.max(end, start + 15));
      }
    }
    // 같은 시각에 시작하는 장소가 뒤로는 다 들어가지 못하고 앞에 자리가 있으면 앞으로 보낸다.
    while (
      anchorIndex + 1 < sortedPlaces.length &&
      timeToMinutes(sortedPlaces[anchorIndex + 1].startTime) === wantedStart &&
      sortedPlaces
        .slice(anchorIndex)
        .reduce((sum, p) => sum + getDuration(p), wantedStart) >
        MAX_END_MINUTES &&
      roomBefore(anchorIndex) + getDuration(sortedPlaces[anchorIndex + 1]) <=
        wantedStart
    ) {
      sortedPlaces[anchorIndex] = sortedPlaces[anchorIndex + 1];
      anchorIndex += 1;
      sortedPlaces[anchorIndex] = anchor;
    }
  }
  // 뒤에 남은 장소들이 15분씩은 들어가도록, 각 장소가 늦어도 마쳐야 하는 시각.
  const latestEnd = (index: number) =>
    MAX_END_MINUTES - 15 * (sortedPlaces.length - 1 - index);
  const next = sortedPlaces[anchorIndex + 1];
  if (
    next &&
    timeToMinutes(next.startTime) < timeToMinutes(anchor.endTime) &&
    timeToMinutes(anchor.endTime) > latestEnd(anchorIndex)
  ) {
    const end = Math.max(latestEnd(anchorIndex), 15);
    if (timeToMinutes(anchor.startTime) > end - 15) {
      anchor.startTime = toExactTime(end - 15);
    }
    anchor.endTime = toExactTime(end);
  }
  const anchorStart = timeToMinutes(anchor.startTime);
  const anchorEnd = timeToMinutes(anchor.endTime);

  let lastEndTime = anchorEnd;
  for (let i = anchorIndex + 1; i < sortedPlaces.length; i++) {
    const curr = sortedPlaces[i];
    const currStart = timeToMinutes(curr.startTime);

    if (currStart < lastEndTime) {
      const currDuration = timeToMinutes(curr.endTime) - currStart;
      const newStart = Math.min(lastEndTime, latestEnd(i) - 15);
      const newEnd = Math.min(newStart + currDuration, latestEnd(i));
      curr.startTime = toExactTime(newStart);
      curr.endTime = toExactTime(Math.max(newEnd, newStart + 15));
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
      curr.startTime = toExactTime(newStart);
      curr.endTime = toExactTime(newEnd);
      lastStartTime = timeToMinutes(curr.startTime);
    } else {
      lastStartTime = timeToMinutes(curr.startTime);
    }
  }

  return preserveUnchanged(sortedPlaces);
};
