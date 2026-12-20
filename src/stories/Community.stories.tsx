import React, { useState } from 'react';
import { Image } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import CommunityScreenView, {
  type CommunityScreenViewProps,
} from '../features/community/screens/CommunityScreen.view';
import {
  BOARDS,
  BoardKey,
  SortKey,
  AnswerFilterKey,
} from '../features/community/constants/board';
import { CommunityPostSummary } from '../features/community/types';

const noop = () => {};

// 앱에 들어 있는 지역 사진을 목록 썸네일로 쓴다.
const PHOTOS: Record<string, number> = {
  'jeju-seongsan': require('../assets/images/home/jeju-seongsan.jpg'),
  'jeonju-hanok': require('../assets/images/home/jeonju-hanok.jpg'),
  'gangneung-gyeongpo': require('../assets/images/home/gangneung-gyeongpo.jpg'),
  'busan-gwangan': require('../assets/images/home/busan-gwangan.jpg'),
  'gyeongju-wolji': require('../assets/images/home/gyeongju-wolji.jpg'),
  'namhae-german': require('../assets/images/home/namhae-german.jpg'),
  'sokcho-yeonggeumjeong': require('../assets/images/home/sokcho-yeonggeumjeong.jpg'),
  'jeju-hyeopjae': require('../assets/images/home/jeju-hyeopjae.jpg'),
  'yeosu-odongdo': require('../assets/images/home/yeosu-odongdo.jpg'),
};
const photo = (name: string) => Image.resolveAssetSource(PHOTOS[name]).uri;

const post = (
  id: number,
  overrides: Partial<CommunityPostSummary> = {},
): CommunityPostSummary => ({
  id,
  userId: `u${id}`,
  category: 'free',
  title: '제주 3일, 뚜벅이로 다녀온 후기',
  author: '한서준',
  level: 3,
  likes: 42,
  dislikes: 1,
  comments: 12,
  views: 1840,
  createdAt: '3시간 전',
  createdAtIso: '2026-08-17T09:00:00Z',
  ...overrides,
});

const FREE_POSTS = [
  post(1, { image: photo('jeju-seongsan') }),
  post(2, {
    title: '성산일출봉 근처 주차 팁 있을까요?',
    author: '오유진',
    level: 1,
    likes: 3,
    comments: 2,
    views: 96,
    createdAt: '방금',
  }),
  post(3, {
    title: '9월 마지막 주 부산 같이 가실 분',
    author: '문지호',
    level: 5,
    likes: 18,
    comments: 31,
    views: 720,
    createdAt: '어제',
  }),
  post(4, {
    image: photo('jeonju-hanok'),
    title: '전주 한옥마을 하루 코스 공유해요',
    author: '한옥사랑',
    level: 4,
    likes: 27,
    comments: 9,
    views: 1210,
    createdAt: '2일 전',
  }),
  post(5, {
    image: photo('gangneung-gyeongpo'),
    title: '강릉 바다 보이는 카페 추천 부탁드려요',
    author: '바다좋아',
    level: 2,
    likes: 0,
    comments: 0,
    views: 41,
    createdAt: '3일 전',
  }),
  post(6, {
    image: photo('busan-gwangan'),
    title:
      '부산 2박 3일 맛집 코스, 광안리에서 해운대까지 걸어서 이동하면 시간이 얼마나 걸리는지 아시는 분 계신가요',
    author: '해운대토박이',
    level: 6,
    likes: 64,
    comments: 128,
    views: 12840,
    createdAt: '4일 전',
  }),
  post(7, {
    title: '여수 밤바다',
    author: '밤바다',
    level: 2,
    likes: 7,
    comments: 0,
    views: 305,
    createdAt: '4일 전',
  }),
  post(8, {
    image: photo('gyeongju-wolji'),
    title:
      '경주 황리단길 한복 대여 후기 (사진 많음) 그리고 첨성대 야간 개장 시간 정리, 동궁과 월지 야경 포인트까지 한 번에',
    author: '신라여행가',
    level: 4,
    likes: 33,
    comments: 15,
    views: 2210,
    createdAt: '5일 전',
  }),
  post(9, {
    title: '속초 중앙시장 닭강정 줄 얼마나 서야 하나요?',
    author: '속초주민',
    level: 3,
    likes: 12,
    comments: 6,
    views: 890,
    createdAt: '5일 전',
  }),
  post(10, {
    title: '제주 동쪽 숙소 추천 — 성산·세화·김녕 중에서 고민 중입니다',
    author: '아주아주긴닉네임을쓰는사람',
    level: 1,
    likes: 2,
    comments: 3,
    views: 142,
    createdAt: '6일 전',
  }),
  post(11, {
    image: photo('namhae-german'),
    title: '남해 독일마을 가을 풍경',
    author: '남해바람',
    level: 5,
    likes: 21,
    comments: 1,
    views: 1030,
    createdAt: '1주 전',
  }),
  post(12, {
    title:
      '대중교통만으로 가능한 당일치기 서울 근교 여행지 모음 (기차·버스 시간표 포함, 2026년 기준으로 다시 정리했습니다)',
    author: '뚜벅이왕',
    level: 7,
    likes: 105,
    comments: 47,
    views: 15320,
    createdAt: '1주 전',
  }),
];

/**
 * 알림 창을 실제로 열고 닫을 수 있게 하는 틀. 초대는 수락·거절하면 목록에서 빠진다.
 */
function CommunityHarness({
  openNotification = false,
  ...props
}: CommunityScreenViewProps & { openNotification?: boolean }) {
  const [notiOpen, setNotiOpen] = useState(openNotification);
  const [invitations, setInvitations] = useState(props.pendingRequests);
  const remove = (id: number) =>
    setInvitations(list => list.filter(item => item.requestId !== id));

  return (
    <CommunityScreenView
      {...props}
      pendingRequests={invitations}
      isNotificationModalVisible={notiOpen}
      setNotificationModalVisible={setNotiOpen}
      onNotificationPress={() => setNotiOpen(true)}
      onAcceptInvitation={remove}
      onRejectInvitation={remove}
    />
  );
}

const meta = {
  title: '04. 커뮤니티/01. 게시판',
  component: CommunityHarness,
  render: args => <CommunityHarness {...args} />,
  // 상단바가 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
  args: {
    posts: FREE_POSTS,
    hotPosts: [FREE_POSTS[0], FREE_POSTS[5], FREE_POSTS[2]],
    boards: BOARDS,
    selectedCategory: 'free' as BoardKey,
    onSelectCategory: action('게시판 전환'),
    selectedSort: 'latest' as SortKey,
    answerFilter: 'all' as AnswerFilterKey,
    onApplyFilters: action('필터 적용'),
    searchQuery: '',
    onSearchChange: action('검색어 입력'),
    onWritePost: action('글쓰기'),
    onPostPress: action('게시글 열기'),
    isLoading: false,
    isRefreshing: false,
    isFetchingNextPage: false,
    isError: false,
    onRefresh: action('당겨서 새로고침'),
    onLoadMore: action('다음 페이지 로드'),
    user: { nickname: '민영', email: 'minyeong@planmate.app' },
    pendingRequests: [],
    isNotificationModalVisible: false,
    setNotificationModalVisible: noop,
    onNotificationPress: action('알림 열기'),
    onNavigateProfile: action('마이페이지 이동'),
    onAcceptInvitation: action('초대 수락'),
    onRejectInvitation: action('초대 거절'),
  },
} satisfies Meta<typeof CommunityHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

const QNA_POSTS = [
  post(21, {
    category: 'qna',
    title: '성산일출봉 근처 주차 팁 있을까요?',
    author: '오유진',
    level: 1,
    likes: 3,
    comments: 5,
    views: 96,
    createdAt: '방금',
  }),
  post(22, {
    category: 'qna',
    title: '부모님과 가는 전주 2박 3일, 이동은 뭐가 편할까요?',
    author: '문지호',
    level: 5,
    likes: 9,
    comments: 12,
    views: 340,
    createdAt: '2시간 전',
  }),
  post(23, {
    category: 'qna',
    title: '강릉 KTX와 렌터카 중 뭐가 나을까요',
    author: '이하늘',
    level: 2,
    likes: 1,
    comments: 0,
    views: 58,
    createdAt: '어제',
  }),
];

const INVITATIONS = [
  { requestId: 1, senderNickname: '한서준', planName: '제주 2박 3일' },
  { requestId: 2, senderNickname: '오유진', planName: '부산 먹방 여행' },
];

export const Case01Free: Story = {
  name: '01. 자유게시판 (뜨는 글 + 목록)',
};

export const Case02Qna: Story = {
  name: '02. 질문게시판',
  args: { selectedCategory: 'qna', posts: QNA_POSTS, hotPosts: [] },
};

export const Case03Empty: Story = {
  name: '03. 글이 없을 때',
  args: { posts: [], hotPosts: [] },
};

export const Case04NoResult: Story = {
  name: '04. 검색 결과 없음',
  args: { posts: [], hotPosts: [], searchQuery: '오로라' },
};

export const Case05Loading: Story = {
  name: '05. 불러오는 중',
  args: { posts: [], hotPosts: [], isLoading: true },
};

export const Case06Error: Story = {
  name: '06. 불러오기 실패',
  args: { posts: [], hotPosts: [], isError: true },
};

export const Case07Notification: Story = {
  name: '07. 알림 (초대 2건)',
  args: {
    pendingRequests: INVITATIONS,
    openNotification: true,
  },
};
