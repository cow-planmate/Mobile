import { orderLabelsFor } from '../services/communityApi';

export const FEED_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?w=800';

export const DURATION_RANGES: Record<
  string,
  { minDays?: number; maxDays?: number }
> = {
  '1일': { minDays: 1, maxDays: 1 },
  '2-3일': { minDays: 2, maxDays: 3 },
  '4일 이상': { minDays: 4 },
};

export const SORT_PARAMS: Record<string, string> = {
  최신순: 'latest',
  인기순: 'views',
  좋아요순: 'likes',
  가져가기순: 'forks',
};

export const ALL = '전체';

/**
 * 상세 필터에 늘 펴 두는 지역. 백엔드 여행지의 시·도 노드 열여섯 개와 이름이 같다.
 *
 * 여행기의 지역은 일정의 여행지 이름이 그대로 저장되고 필터는 그 이름과 글자가 같아야
 * 걸러 준다. 그래서 '전남'·'광주'·'제주'가 아니라 백엔드의 '전남광주'·'제주도'를 쓴다.
 * 서버가 세어 주는 이 밖의 이름(시·군, 옛 이름)은 화면이 뒤에 붙인다.
 * 이름은 regionCoords가 쓰는 이름과 같아야 지도 좌표가 붙는다.
 */
export const FEED_REGIONS = [
  '서울',
  '부산',
  '대구',
  '인천',
  '대전',
  '울산',
  '세종',
  '경기',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남광주',
  '경북',
  '경남',
  '제주도',
];

export const TAGS = ['#뚜벅이최적화', '#극한의J', '#여유로운P', '#동선낭비없는'];
export const DURATIONS = [ALL, '1일', '2-3일', '4일 이상'];
export const SORT_OPTIONS = ['최신순', '인기순', '좋아요순', '가져가기순'];

/** 필터 창의 정렬 선택지. 기준과 순서를 한 줄에서 함께 고른다. */
export const SORT_CHOICES: {
  label: string;
  sortBy: string;
  order: 'asc' | 'desc';
}[] = [
  { label: '최신순', sortBy: '최신순', order: 'desc' },
  { label: '오래된순', sortBy: '최신순', order: 'asc' },
  { label: '인기순', sortBy: '인기순', order: 'desc' },
  { label: '좋아요순', sortBy: '좋아요순', order: 'desc' },
  { label: '가져간 순', sortBy: '가져가기순', order: 'desc' },
];

/** 정렬의 기본 기준. 순서의 기본은 내림차순이다. */
export const DEFAULT_SORT_BY = SORT_OPTIONS[0];

/** '가져가기순'은 정렬 이름이고, 화면에서는 웹과 같이 '가져간 순'으로 읽힌다. */
export const quickSortLabel = (option: string) =>
  option === '가져가기순' ? '가져간 순' : option;

/** 목록 위 정렬 단추에 적는 이름. 순서를 뒤집었으면 그것도 함께 적는다. */
export const sortButtonLabel = (sortBy: string, order: 'asc' | 'desc') => {
  if (order === 'desc') return quickSortLabel(sortBy);
  const asc = orderLabelsFor(sortBy).asc;
  return sortBy === '최신순' ? asc : `${quickSortLabel(sortBy)} · ${asc}`;
};
