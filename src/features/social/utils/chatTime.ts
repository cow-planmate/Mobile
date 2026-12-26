const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (value: number) => String(value).padStart(2, '0');

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const isSameDay = (a: string, b: string) =>
  startOfDay(new Date(a)) === startOfDay(new Date(b));

/** 쪽지함 줄의 시각. 오늘은 지난 시간, 어제는 "어제", 그 전은 날짜로 쓴다. */
export const roomTime = (iso: string, now = new Date()): string => {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';

  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;

  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days <= 0) return `${Math.floor(minutes / 60)}시간 전`;
  if (days === 1) return '어제';

  const monthDay = `${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
  return date.getFullYear() === now.getFullYear()
    ? monthDay
    : `${date.getFullYear()}.${monthDay}`;
};

/** 대화 사이에 넣는 날짜 줄. 올해가 아니면 연도도 쓴다. */
export const dayLabel = (iso: string, now = new Date()): string => {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  const label = `${date.getMonth() + 1}월 ${date.getDate()}일 ${
    WEEKDAYS[date.getDay()]
  }요일`;
  return date.getFullYear() === now.getFullYear()
    ? label
    : `${date.getFullYear()}년 ${label}`;
};
