import { formatPeriod } from '../../../utils/timeUtils';
import { toPlanDate } from './planDate';

/**
 * 마이페이지 일정 행 왼쪽 레일에 들어갈 값.
 *
 * 예정된 일정은 D-day를, 지난 일정은 출발 날짜를 세운다. 지난 여행에서
 * "며칠 지났나(D+17)"는 아무 것도 알려주지 않고, "언제 갔나"가 궁금하기 때문이다.
 */
export type PlanRail = { value: string; caption: string };

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

/** 오늘부터 출발일까지 남은 날. 출발일이 없으면 undefined. */
export const getDaysUntilStart = (startDate?: string): number | undefined => {
  const start = toPlanDate(startDate);
  if (!start) return undefined;
  const diff = start.getTime() - startOfToday().getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
};

/** 여행 중이면 오늘이 며칠째인지. 첫날은 D-Day로 보이므로 둘째 날부터 센다. */
export const getTravelDay = (
  startDate?: string,
  endDate?: string,
): number | undefined => {
  const days = getDaysUntilStart(startDate);
  const daysToEnd = getDaysUntilStart(endDate);
  if (days === undefined || daysToEnd === undefined) return undefined;
  return days < 0 && daysToEnd >= 0 ? 1 - days : undefined;
};

/** 예정된 일정 레일 — D-1 / 내일, 여행 중이면 2일차 / 여행 중 */
export const getUpcomingRail = (
  startDate?: string,
  endDate?: string,
): PlanRail => {
  const travelDay = getTravelDay(startDate, endDate);
  if (travelDay) return { value: `${travelDay}일차`, caption: '여행 중' };

  const days = getDaysUntilStart(startDate);
  if (days === undefined) return { value: '미정', caption: '' };
  if (days === 0) return { value: 'D-Day', caption: '오늘' };
  if (days === 1) return { value: 'D-1', caption: '내일' };
  if (days < 0) return { value: `D+${Math.abs(days)}`, caption: '지남' };

  const start = toPlanDate(startDate)!;
  return {
    value: `D-${days}`,
    caption: `${start.getMonth() + 1}월 ${start.getDate()}일`,
  };
};

/** 지난 일정 레일 — 8.15 / 2026년 */
export const getPastRail = (startDate?: string): PlanRail => {
  const start = toPlanDate(startDate);
  if (!start) return { value: '—', caption: '날짜 없음' };
  return {
    value: `${start.getMonth() + 1}.${start.getDate()}`,
    caption: `${start.getFullYear()}년`,
  };
};

/** 2박 3일. 끝 날짜가 없으면 당일치기로 본다. */
export const getTripDuration = (
  startDate?: string,
  endDate?: string,
): string | undefined => {
  const start = toPlanDate(startDate);
  if (!start) return undefined;
  const end = toPlanDate(endDate) ?? start;
  const nights = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
  );
  return nights === 0 ? '당일치기' : `${nights}박 ${nights + 1}일`;
};

/**
 * 2026.09.05 ~ 2026.09.07
 *
 * 프로필 응답의 날짜는 점 표기라 formatPeriod에 그대로 넣으면 parseLocalDate가
 * 읽지 못하고 빈 문자열이 된다. 점을 읽을 줄 아는 toPlanDate로 먼저 세운다.
 */
export const getPlanPeriodText = (
  startDate?: string,
  endDate?: string,
): string => {
  const start = toPlanDate(startDate);
  if (!start) return '';
  return formatPeriod(start, toPlanDate(endDate) ?? null);
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const toShortDay = (date: Date) =>
  `${date.getMonth() + 1}.${date.getDate()}(${WEEKDAYS[date.getDay()]})`;

/**
 * 12.19(토) ~ 12.21(월)
 *
 * 일정 카드 안의 기간. 연도는 왼쪽 상자가 이미 말해 주므로 빼고 요일을 붙인다.
 * 당일치기는 날짜 하나만 쓴다.
 */
export const getPlanPeriodShort = (
  startDate?: string,
  endDate?: string,
): string => {
  const start = toPlanDate(startDate);
  if (!start) return '';
  const end = toPlanDate(endDate) ?? start;
  if (end.getTime() === start.getTime()) return toShortDay(start);
  return `${toShortDay(start)} ~ ${toShortDay(end)}`;
};
