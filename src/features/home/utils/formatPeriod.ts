import { formatMonthDayWeekday } from '../../../utils/timeUtils';

/** 한 칸에 들어가도록 연도를 빼고 요일을 붙인다. 12.19(토) ~ 12.21(월) */
export const formatPeriod = (startDate: Date | string, endDate: Date | string) => {
  const start = formatMonthDayWeekday(startDate);
  const end = formatMonthDayWeekday(endDate);
  return start === end ? start : `${start} ~ ${end}`;
};
