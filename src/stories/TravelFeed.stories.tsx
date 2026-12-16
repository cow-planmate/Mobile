import React, { useMemo, useState } from 'react';
import { Image } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import TravelFeedScreenView, {
  AppliedChip,
  TravelFeedScreenViewProps,
} from '../features/community/screens/TravelFeedScreen.view';
import type { TravelFeedItem } from '../features/community/components/TravelFeedList';
import { normalize } from '../utils/normalize';
import {
  ALL,
  FEED_REGIONS,
  DEFAULT_SORT_BY,
  sortButtonLabel,
} from '../features/community/constants/travelFeed';

type Order = 'asc' | 'desc';

// 사진은 앱에 들어 있는 파일을 쓴다. 네트워크 없이도 스토리가 같은 모양으로 뜬다.
const photo = (source: number) => Image.resolveAssetSource(source).uri;

const feed = (
  id: number,
  overrides: Partial<TravelFeedItem> = {},
): TravelFeedItem => ({
  id: String(id),
  title: '제주 한 바퀴, 렌터카 없이 뚜벅이로 다녀온 2박 3일',
  description:
    '렌터카 없이 버스만으로 돌아본 제주 동쪽 코스예요. 첫날은 성산일출봉 일출을 보고 섭지코지까지, 둘째 날은 우도에 배를 타고 들어가 자전거로 한 바퀴를 돌았어요. 마지막 날에는 함덕해수욕장에서 쉬다가 공항으로 갔어요. 버스 시간표와 환승 팁도 함께 적어 두었어요.',
  author: '귤밭산책',
  authorAvatar: '',
  thumbnailUrl: photo(require('../assets/images/home/jeju-seongsan.jpg')),
  createdAt: '3시간 전',
  likes: 128,
  dislikes: 2,
  comments: 24,
  views: 3420,
  forks: 56,
  location: '제주',
  duration: '2박 3일',
  routePlaces: ['성산일출봉', '섭지코지', '우도', '함덕해수욕장'],
  placeCount: 9,
  ...overrides,
});

const ITEMS: TravelFeedItem[] = [
  feed(1),
  feed(2, {
    title: '전주 한옥마을 하루 코스',
    description: '먹거리와 한복 대여까지 하루에 끝냈어요.',
    author: '한옥사랑',
    thumbnailUrl: photo(require('../assets/images/home/jeonju-hanok.jpg')),
    createdAt: '어제',
    likes: 64,
    comments: 9,
    views: 1210,
    forks: 18,
    location: '전북',
    duration: '1일',
    routePlaces: ['전주 한옥마을', '경기전', '오목대'],
    placeCount: 5,
  }),
  feed(3, {
    title: '강릉 바다 보이는 카페 투어',
    description:
      '경포호에서 시작해 오죽헌을 들렀다가 정동진까지 바다를 따라 이어지는 카페 코스예요. 창가 자리가 좋은 곳 위주로 골랐고, 가게마다 대기 시간과 대표 메뉴를 함께 적었어요.',
    author: '바다좋아',
    thumbnailUrl: photo(
      require('../assets/images/home/gangneung-gyeongpo.jpg'),
    ),
    createdAt: '2일 전',
    likes: 87,
    comments: 15,
    views: 2210,
    forks: 31,
    location: '강원',
    duration: '1박 2일',
    routePlaces: ['경포호', '오죽헌', '정동진'],
    placeCount: 6,
  }),
  feed(4, {
    title: '부산 미식 3일, 시장부터 해변까지 먹으면서 걸은 기록',
    description:
      '돼지국밥에서 씨앗호떡까지 먹으며 걸은 기록이에요. 하루에 한 동네씩만 돌아서 걷는 시간은 많지 않아요. 비 오는 날 대신 갈 수 있는 실내 코스도 따로 모아 두었고, 가격과 대기 시간도 적었어요.',
    author: '서연',
    thumbnailUrl: photo(require('../assets/images/home/busan-gamcheon.jpg')),
    createdAt: '3일 전',
    likes: 203,
    comments: 41,
    views: 5180,
    forks: 102,
    location: '부산',
    duration: '2박 3일',
    routePlaces: ['감천문화마을', '해운대', '광안리', '자갈치시장'],
    placeCount: 11,
  }),
  feed(5, {
    title: '경주 야경 산책',
    description: '월지와 첨성대를 밤에 걸었어요.',
    author: '지훈',
    thumbnailUrl: photo(require('../assets/images/home/gyeongju-wolji.jpg')),
    createdAt: '1주 전',
    likes: 39,
    comments: 5,
    views: 780,
    forks: 12,
    location: '경북',
    duration: '1박 2일',
    routePlaces: ['월지', '첨성대', '불국사'],
    placeCount: 4,
  }),
];

const REGIONS = [ALL, ...FEED_REGIONS];

type Initial = {
  query?: string;
  region?: string;
  duration?: string;
  tag?: string | null;
  sortBy?: string;
  sortOrder?: Order;
  filterOpen?: boolean;
  notiOpen?: boolean;
};

/**
 * 여행기 화면에 필요한 상태를 한 곳에 모은 틀. 정적인 스토리는 시작값과 덮어쓸 값만 넘기고,
 * 필터·정렬 창은 직접 열고 닫아 볼 수 있다. 서버 대신 위 예시 글로 거르고 정렬한다.
 */
function TravelFeedHarness({
  initial = {},
  invitations: initialInvitations = [],
  overrides = {},
}: {
  initial?: Initial;
  invitations?: TravelFeedScreenViewProps['pendingRequests'];
  overrides?: Partial<TravelFeedScreenViewProps>;
}) {
  const [query, setQuery] = useState(initial.query ?? '');
  const [region, setRegion] = useState(initial.region ?? ALL);
  const [duration, setDuration] = useState(initial.duration ?? ALL);
  const [tag, setTag] = useState<string | null>(initial.tag ?? null);
  const [sortBy, setSortBy] = useState(initial.sortBy ?? DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] = useState<Order>(
    initial.sortOrder ?? 'desc',
  );

  // 창 안에서 고르는 값은 '적용하기'를 눌러야 목록에 반영된다.
  const [tempRegion, setTempRegion] = useState(region);
  const [tempDuration, setTempDuration] = useState(duration);
  const [tempTag, setTempTag] = useState<string | null>(tag);
  const [tempSortBy, setTempSortBy] = useState(sortBy);
  const [tempSortOrder, setTempSortOrder] = useState<Order>(sortOrder);

  const [filterOpen, setFilterOpen] = useState(initial.filterOpen ?? false);
  const [invitations, setInvitations] = useState(initialInvitations);
  const removeInvitation = (id: number) =>
    setInvitations(list => list.filter(item => item.requestId !== id));
  const [notiOpen, setNotiOpen] = useState(initial.notiOpen ?? false);

  const visible = useMemo(() => {
    const days = (text: string) => {
      const match = text.match(/(\d+)일/);
      return match ? Number(match[1]) : 1;
    };
    const filtered = ITEMS.filter(item => {
      const q = query.trim();
      if (
        q &&
        ![item.title, item.location, item.author].some(text => text.includes(q))
      ) {
        return false;
      }
      if (region !== ALL && item.location !== region) return false;
      if (duration === '1일' && days(item.duration) !== 1) return false;
      if (duration === '2-3일' && ![2, 3].includes(days(item.duration)))
        return false;
      if (duration === '4일 이상' && days(item.duration) < 4) return false;
      return true;
    });
    const key =
      sortBy === '인기순'
        ? 'views'
        : sortBy === '좋아요순'
        ? 'likes'
        : sortBy === '가져가기순'
        ? 'forks'
        : null;
    return [...filtered].sort((a, b) => {
      const diff = key ? a[key] - b[key] : Number(a.id) - Number(b.id);
      return sortOrder === 'desc' ? -diff : diff;
    });
  }, [query, region, duration, sortBy, sortOrder]);

  // 정렬도 상세 필터 안에서 고른다. 기본(최신순·내림차순)에서 바꿨을 때만 조건 칩이 된다.
  const isSortChanged = sortBy !== DEFAULT_SORT_BY || sortOrder !== 'desc';
  const appliedChips = [
    region !== ALL && {
      key: 'region',
      label: region,
      clear: () => setRegion(ALL),
    },
    duration !== ALL && {
      key: 'duration',
      label: duration,
      clear: () => setDuration(ALL),
    },
    tag && { key: 'tag', label: tag, clear: () => setTag(null) },
    isSortChanged && {
      key: 'sort',
      label: sortButtonLabel(sortBy, sortOrder),
      clear: () => {
        setSortBy(DEFAULT_SORT_BY);
        setSortOrder('desc');
      },
    },
  ].filter(Boolean) as AppliedChip[];
  const activeFilterCount = appliedChips.length;

  // 펼친 단추의 안쪽 여백(시안: 왼쪽 14, 오른쪽 18). 접힘 애니메이션은 화면 본체에만 있다.
  // normalize는 UI 스레드에서 부를 수 없어 애니메이션 밖에서 미리 계산한다.
  const paddingLeft = normalize(14);
  const paddingRight = normalize(18);
  const createButtonStyle = useAnimatedStyle(() => ({
    paddingLeft,
    paddingRight,
  }));
  const createLabelStyle = useAnimatedStyle(() => ({}));

  const props: TravelFeedScreenViewProps = {
    nickname: '민영',
    email: 'minyeong@planmate.app',
    pendingRequests: invitations,
    onNotificationPress: () => setNotiOpen(true),
    onNavigateProfile: action('마이페이지 이동'),

    searchQuery: query,
    onChangeSearchQuery: setQuery,
    activeFilterCount,
    onOpenFilter: () => {
      setTempRegion(region);
      setTempDuration(duration);
      setTempTag(tag);
      setTempSortBy(sortBy);
      setTempSortOrder(sortOrder);
      setFilterOpen(true);
    },
    totalCount: visible.length,
    appliedChips,

    feedItems: visible,
    onItemPress: action('여행기 열기'),
    isLoading: false,
    isError: false,
    isLoadingMore: false,
    isRefreshing: false,
    isFiltered: Boolean(query.trim()) || activeFilterCount > 0,
    onRefresh: action('당겨서 새로고침'),
    onLoadMore: action('다음 페이지 로드'),
    onScrollOffset: () => {},

    createButtonStyle,
    createLabelStyle,
    onCreateButtonLayout: () => {},
    onCreateLabelLayout: () => {},
    onCreatePress: action('여행기 쓰기'),

    isFilterVisible: filterOpen,
    onCloseFilter: () => setFilterOpen(false),
    regions: REGIONS,
    tempRegion,
    onSelectRegion: setTempRegion,
    tempDuration,
    onSelectDuration: setTempDuration,
    tempTag,
    onSelectTag: setTempTag,
    onResetFilters: () => {
      setTempRegion(ALL);
      setTempDuration(ALL);
      setTempTag(null);
      setTempSortBy(DEFAULT_SORT_BY);
      setTempSortOrder('desc');
    },
    onApplyFilters: () => {
      setRegion(tempRegion);
      setDuration(tempDuration);
      setTag(tempTag);
      setSortBy(tempSortBy);
      setSortOrder(tempSortOrder);
      setFilterOpen(false);
    },

    tempSortBy,
    onSelectSortBy: setTempSortBy,
    tempSortOrder,
    onSelectSortOrder: setTempSortOrder,

    isNotificationVisible: notiOpen,
    onCloseNotification: () => setNotiOpen(false),
    onAccept: removeInvitation,
    onReject: removeInvitation,
    ...overrides,
  };

  return <TravelFeedScreenView {...props} />;
}

const meta = {
  title: '04. 커뮤니티/02. 여행기',
  // 상단바가 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

const INVITATIONS = [
  { requestId: 1, senderNickname: '한서준', planName: '제주 2박 3일' },
  { requestId: 2, senderNickname: '오유진', planName: '부산 먹방 여행' },
];

export const Case01List: Story = {
  name: '01. 여행기 목록',
  render: () => <TravelFeedHarness />,
};

export const Case02Filter: Story = {
  name: '02. 필터·정렬 창',
  render: () => <TravelFeedHarness initial={{ filterOpen: true }} />,
};

export const Case03Applied: Story = {
  name: '03. 조건 적용 (경북 · 인기순)',
  render: () => (
    <TravelFeedHarness
      initial={{ region: '경북', sortBy: '인기순', sortOrder: 'desc' }}
    />
  ),
};

export const Case04NoResult: Story = {
  name: '04. 검색 결과 없음',
  render: () => <TravelFeedHarness initial={{ query: '오로라' }} />,
};

export const Case05Loading: Story = {
  name: '05. 불러오는 중',
  render: () => (
    <TravelFeedHarness overrides={{ feedItems: [], isLoading: true }} />
  ),
};

export const Case06Error: Story = {
  name: '06. 불러오기 실패',
  render: () => (
    <TravelFeedHarness overrides={{ feedItems: [], isError: true }} />
  ),
};

export const Case07Notification: Story = {
  name: '07. 알림 (초대 2건)',
  render: () => (
    <TravelFeedHarness initial={{ notiOpen: true }} invitations={INVITATIONS} />
  ),
};
