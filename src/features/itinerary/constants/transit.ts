
export const TRAFFIC_TYPE = {
  SUBWAY: 1,
  BUS: 2,
  WALK: 3,
  TRAIN: 4,
  EXPRESS_BUS: 5,
  INTERCITY_BUS: 6,
  FLIGHT: 7,
} as const;

export const PATH_TYPE = {
  SUBWAY: 1,
  BUS: 2,
  SUBWAY_BUS: 3,
} as const;

export const BUS_TYPE_LABELS: Record<number, string> = {
  1: '일반',
  2: '좌석',
  3: '마을',
  4: '직행',
  5: '공항',
  6: '간선',
  11: '간선',
  12: '지선',
};

export const SUBWAY_COLORS: Record<number, string> = {
  1: '#0052A4',
  2: '#00A84D',
  3: '#EF7C1C',
  4: '#00A5DE',
  5: '#996CAC',
  6: '#CD7C2F',
  7: '#747F00',
  8: '#E6186C',
  9: '#BDB092',
};

export const DEFAULT_SUBWAY_COLOR = '#3B82F6';

/** 간선 버스만 파랑, 나머지 버스는 초록 */
export const TRUNK_BUS_COLOR = '#1D4ED8';
export const BUS_COLOR = '#4D7C0F';

export const WALK_COLOR = '#D1D5DB';

/** 도시를 오가는 교통수단. group은 경로를 종류별로 거를 때 쓰는 이름이다. */
export const INTERCITY_TRAFFIC: Record<
  number,
  { label: string; group: string; color: string }
> = {
  [TRAFFIC_TYPE.TRAIN]: { label: '기차', group: '기차', color: '#6D28D9' },
  [TRAFFIC_TYPE.EXPRESS_BUS]: {
    label: '고속버스',
    group: '버스',
    color: BUS_COLOR,
  },
  [TRAFFIC_TYPE.INTERCITY_BUS]: {
    label: '시외버스',
    group: '버스',
    color: BUS_COLOR,
  },
  [TRAFFIC_TYPE.FLIGHT]: { label: '비행기', group: '비행기', color: '#0E7490' },
};

export const stepColor = (step: {
  trafficType: number | null;
  subwayCode: number | null;
  busType: number | null;
}): string => {
  if (step.trafficType === TRAFFIC_TYPE.BUS) {
    return step.busType != null && BUS_TYPE_LABELS[step.busType] === '간선'
      ? TRUNK_BUS_COLOR
      : BUS_COLOR;
  }
  if (step.trafficType === TRAFFIC_TYPE.SUBWAY) {
    return (
      (step.subwayCode != null && SUBWAY_COLORS[step.subwayCode]) ||
      DEFAULT_SUBWAY_COLOR
    );
  }
  if (step.trafficType != null && INTERCITY_TRAFFIC[step.trafficType]) {
    return INTERCITY_TRAFFIC[step.trafficType].color;
  }
  return WALK_COLOR;
};

// ODsay 일일 호출 한도를 넘기면 apiKeyAuthFailed가 돌아온다. 경로가 실제로 없는
// 경우와 구분해서 안내하기 위해 웹(planmate2.0)과 같은 문구·판정 기준을 쓴다.
export const TRANSIT_API_LIMIT_MESSAGE =
  '현재 대중교통 경로 조회 한도가 제한되어 있어요.\n이용 한도는 추후 확대될 예정입니다.';

export const TRANSIT_API_LIMIT_SUMMARY = '대중교통 조회 한도 초과';

export const isTransitApiLimitError = (value: unknown): boolean => {
  const target = value as Record<string, any> | null | undefined;
  const data = (target?.response?.data ?? target) as
    | Record<string, any>
    | null
    | undefined;
  return [
    target?.code,
    target?.message,
    data?.code,
    data?.message,
    data?.error,
    data?.error?.code,
    data?.error?.message,
  ].some(candidate =>
    String(candidate ?? '')
      .toLowerCase()
      .includes('apikeyauthfailed'),
  );
};
