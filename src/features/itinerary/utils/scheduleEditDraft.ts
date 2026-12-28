import {
  DEFAULT_DAY_END,
  DEFAULT_DAY_START,
  normalizeTime,
  timeToMinutes,
  toWireTime,
} from '../../../utils/timeUtils';

export const MAX_TRIP_DAYS = 14;

export interface PeriodDay {
  timetableId?: number | null;
  date: Date;
  startTime: string;
  endTime: string;
  places: any[];
}

export interface DayTimes {
  startTime: string;
  endTime: string;
}

/** 저장하기 전까지 모아 두는 변경. 원래 일정은 건드리지 않아 되돌리면 그대로 돌아온다. */
export interface PeriodDraft {
  /** 출발일을 옮긴 일수. 음수면 앞으로 옮긴 것이다. */
  shift: number;
  count: number;
  /** 시간을 바꾼 날만 담는다. 키는 0부터 세는 일차. */
  times: Record<number, DayTimes>;
}

export const addDays = (date: Date, amount: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);

/** 시각은 빼고 날짜만 센다. */
export const diffDays = (from: Date, to: Date) =>
  Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86400000,
  );

export const toPeriodDays = (
  days: {
    timetableId?: number | null;
    date: Date;
    startTime?: string;
    endTime?: string;
    places?: any[];
  }[],
): PeriodDay[] =>
  days.map(day => ({
    timetableId: day.timetableId,
    date: new Date(day.date),
    startTime: day.startTime || DEFAULT_DAY_START,
    endTime: day.endTime || DEFAULT_DAY_END,
    places: day.places || [],
  }));

/**
 * 창을 연 뒤 다른 사람이 넣거나 뺀 장소를 반영한다. 날짜와 시간은 연 때의 것을 지킨다.
 * 사라지는 장소를 알리는 문구와 확인창이 지금 일정을 기준으로 나오게 한다.
 */
export const withCurrentPlaces = (
  initial: PeriodDay[],
  current: {
    timetableId?: number | null;
    date: Date;
    places?: any[];
  }[],
): PeriodDay[] =>
  initial.map(day => {
    const now = current.find(other =>
      day.timetableId != null && other.timetableId != null
        ? String(other.timetableId) === String(day.timetableId)
        : diffDays(day.date, other.date) === 0,
    );
    return { ...day, places: now?.places ?? [] };
  });

/** 원래 일정에 변경을 얹은 결과. 늘어난 날은 마지막 날 다음 날짜와 같은 시간을 쓴다. */
export const applyPeriodDraft = (
  initial: PeriodDay[],
  { shift, count, times }: PeriodDraft,
): PeriodDay[] => {
  const days: PeriodDay[] = [];
  for (let i = 0; i < count; i++) {
    const base = initial[i];
    const previous = days[i - 1];
    days.push({
      date: base
        ? addDays(base.date, shift)
        : addDays(previous?.date ?? new Date(), 1),
      startTime: (times[i] ?? base ?? previous)?.startTime ?? DEFAULT_DAY_START,
      endTime: (times[i] ?? base ?? previous)?.endTime ?? DEFAULT_DAY_END,
      places: base?.places ?? [],
    });
  }
  return days;
};

export const formatTripLength = (count: number) =>
  count <= 1 ? '당일치기' : `${count - 1}박 ${count}일`;

/** 줄어들어 사라지는 날의 장소. 없으면 null. */
export const getRemovedPlaces = (initial: PeriodDay[], count: number) => {
  const dayNumbers: number[] = [];
  let placeCount = 0;
  initial.forEach((day, index) => {
    if (index < count || day.places.length === 0) return;
    dayNumbers.push(index + 1);
    placeCount += day.places.length;
  });
  if (placeCount === 0) return null;
  const first = dayNumbers[0];
  const last = dayNumbers[dayNumbers.length - 1];
  return {
    label: first === last ? `${first}일차` : `${first}~${last}일차`,
    placeCount,
  };
};

export const getPeriodChanges = (initial: PeriodDay[], draft: PeriodDraft) => {
  const days = applyPeriodDraft(initial, draft);
  const untouched = applyPeriodDraft(initial, { ...draft, times: {} });
  return {
    start: draft.shift !== 0,
    count: draft.count !== initial.length,
    times: days.some(
      (day, index) =>
        normalizeTime(day.startTime) !==
          normalizeTime(untouched[index].startTime) ||
        normalizeTime(day.endTime) !== normalizeTime(untouched[index].endTime),
    ),
  };
};

/** 한 가지만 바꾸면 그 내용을, 두 가지 이상이면 "변경 저장"을 보여 준다. */
export const getSaveLabel = (initial: PeriodDay[], draft: PeriodDraft) => {
  const changes = getPeriodChanges(initial, draft);
  const changed = [changes.start, changes.count, changes.times].filter(Boolean);
  if (changed.length !== 1) return '변경 저장';
  if (changes.start) {
    const start = addDays(initial[0].date, draft.shift);
    return `${start.getMonth() + 1}월 ${start.getDate()}일 출발로 변경`;
  }
  if (changes.count) return `${formatTripLength(draft.count)}로 변경`;
  return '하루 시간 변경';
};

/**
 * 그날 넣은 장소가 시간표 밖으로 밀려나 사라지지 않게, 모자란 쪽만 정시까지 넓힌다.
 * 일정을 다시 열 때 하루 범위를 넓히는 것과 같은 기준이다.
 */
export const coverPlaces = (times: DayTimes, places: any[]): DayTimes => {
  const starts = places.map(place => timeToMinutes(place.startTime));
  const ends = places.map(place =>
    timeToMinutes(normalizeTime(place.endTime)),
  );
  const first = Math.min(...starts);
  const last = Math.max(...ends);
  const toTime = (hour: number) => `${String(hour).padStart(2, '0')}:00:00`;
  return {
    startTime:
      first < timeToMinutes(times.startTime)
        ? toTime(Math.floor(first / 60))
        : times.startTime,
    endTime:
      last > timeToMinutes(normalizeTime(times.endTime))
        ? toWireTime(toTime(Math.ceil(last / 60)))
        : times.endTime,
  };
};

const withSubjectParticle = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return `${word}${code >= 0 && code <= 11171 && code % 28 ? '이' : '가'}`;
};

/** 고른 시간이 장소 때문에 넓어졌으면 그 이유를, 그대로면 null을 준다. */
export const getCoverNotice = (
  picked: DayTimes,
  places: any[],
): string | null => {
  const covered = coverPlaces(picked, places);
  const reasons: string[] = [];
  if (covered.startTime !== picked.startTime) {
    const first = places.reduce((a, b) =>
      timeToMinutes(b.startTime) < timeToMinutes(a.startTime) ? b : a,
    );
    reasons.push(
      `${withSubjectParticle(first.name)} ${normalizeTime(
        first.startTime,
      )}에 시작해 ${normalizeTime(covered.startTime)}부터로 맞췄어요.`,
    );
  }
  if (covered.endTime !== picked.endTime) {
    const endOf = (place: any) => timeToMinutes(normalizeTime(place.endTime));
    const last = places.reduce((a, b) => (endOf(b) > endOf(a) ? b : a));
    reasons.push(
      `${withSubjectParticle(last.name)} ${normalizeTime(
        last.endTime,
      )}에 끝나 ${normalizeTime(covered.endTime)}까지로 맞췄어요.`,
    );
  }
  if (reasons.length === 0) return null;
  return [...reasons, '더 줄이려면 장소 시간을 먼저 옮겨 주세요.'].join('\n');
};

/** 하루 시간이 잘못됐으면 알림에 쓸 제목과 문구를, 괜찮으면 null을 준다. */
export const getDayTimeError = (dayNumber: number, times: DayTimes) => {
  // 하루 끝은 23:59로 저장되지만 화면에서는 24:00이므로 24:00으로 센다.
  const length =
    timeToMinutes(normalizeTime(times.endTime)) -
    timeToMinutes(times.startTime);
  if (length <= 0) {
    return {
      title: '시간을 다시 정해 주세요',
      message: `${dayNumber}일차의 종료 시간은 시작 시간보다 늦어야 해요.`,
    };
  }
  if (length < 60) {
    return {
      title: '시간을 다시 정해 주세요',
      message: `${dayNumber}일차의 일정 시간은 1시간 이상이어야 해요.`,
    };
  }
  return null;
};
