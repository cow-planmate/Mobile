import axios from 'axios';
import { useAuthStore } from '../../store/useAuthStore';
import { ago, ME } from './fixtures';

/**
 * 스토리북에서 서버 대신 예시 응답을 돌려주는 가짜 어댑터.
 * 주소의 경로만 보고 맞는 예시를 고른다. 모르는 주소는 404다.
 */

const page = <T>(items: T[]) => ({
  items,
  page: 0,
  size: items.length || 20,
  totalElements: items.length,
  totalPages: 1,
});

const summary = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  userId: `u${id}`,
  category: 'free',
  title: '제주 3일, 뚜벅이로 다녀온 후기',
  author: '한서준',
  level: 3,
  likes: 42,
  dislikes: 1,
  comments: 3,
  views: 1840,
  createdAt: ago(180),
  ...over,
});

const FREE_POST = {
  ...summary(1),
  userId: 'u1',
  contentText:
    '렌터카 없이 버스로만 제주를 한 바퀴 돌았어요.\n\n공항에서 애월까지는 202번을 탔고, 협재는 해안도로를 따라 걸었어요. 버스 간격이 길어서 시간표를 미리 찍어 두는 게 좋았어요.\n\n저녁은 시장 근처에서 해결하면 비용이 많이 줄어요.',
  content: null,
  myReaction: null,
};

const FEED_POST = {
  ...summary(11, {
    category: 'feed',
    title: '제주 한 바퀴, 렌터카 없이 뚜벅이로 다녀온 2박 3일',
    location: '제주',
    region: '제주',
    durationDays: 3,
    forks: 12,
    views: 2310,
    likes: 87,
    comments: 3,
    tags: ['뚜벅이최적화', '여유로운P'],
    placeCount: 6,
  }),
  userId: 'u11',
  contentText:
    '버스와 도보만으로 짠 코스예요. 이동이 길어지는 구간은 카페에서 쉬어 가도록 넣었어요.',
  content: null,
  myReaction: null,
  itinerary: {
    plan: { destinationId: 1, destinationName: '제주' },
    days: [
      {
        day: 1,
        date: '2026-12-19',
        items: [
          {
            time: '09:30',
            endTime: '10:30',
            place: '제주국제공항',
            category: '교통',
            lat: 33.5113,
            lng: 126.493,
          },
          {
            time: '11:30',
            endTime: '13:00',
            place: '애월 카페거리',
            category: '음식점',
            lat: 33.4623,
            lng: 126.3106,
          },
          {
            time: '14:00',
            endTime: '16:00',
            place: '협재 해수욕장',
            category: '관광지',
            lat: 33.394,
            lng: 126.239,
          },
        ],
      },
      {
        day: 2,
        date: '2026-12-20',
        items: [
          {
            time: '09:00',
            endTime: '11:00',
            place: '성산일출봉',
            category: '관광지',
            lat: 33.4584,
            lng: 126.9425,
          },
          {
            time: '12:00',
            endTime: '13:30',
            place: '세화 해변 식당',
            category: '음식점',
            lat: 33.5242,
            lng: 126.8607,
          },
        ],
      },
      {
        day: 3,
        date: '2026-12-21',
        items: [
          {
            time: '10:00',
            endTime: '12:00',
            place: '한라산 둘레길',
            category: '관광지',
            lat: 33.3617,
            lng: 126.5292,
          },
        ],
      },
    ],
  },
};

const comments = (postId: number) =>
  page([
    {
      id: 1,
      postId,
      parentId: null,
      userId: 'u2',
      author: '오유진',
      level: 1,
      content: '버스 시간표 공유해 주셔서 감사해요!',
      createdAt: ago(120),
    },
    {
      id: 2,
      postId,
      parentId: 1,
      userId: 'u1',
      author: '한서준',
      level: 3,
      content: '도움이 됐다니 다행이에요.',
      createdAt: ago(90),
    },
    {
      id: 3,
      postId,
      parentId: null,
      userId: 'u3',
      author: '문지호',
      level: 5,
      content: '저도 다음 달에 비슷하게 가려고 해요.',
      createdAt: ago(30),
    },
  ]);

const user = (id: string, nickname: string) => ({
  userId: id,
  nickname,
  profileImageUrl: null,
  avatarHash: null,
});

const ROOM = {
  roomId: 1,
  partner: user('u2', '오유진'),
  lastMessage: '내일 같이 갈래요?',
  lastMessageAt: ago(12),
  unreadCount: 2,
};

const MESSAGES = [
  {
    id: 4,
    roomId: 1,
    senderId: 'u2',
    content: '내일 같이 갈래요?',
    createdAt: ago(12),
    deleted: false,
  },
  {
    id: 3,
    roomId: 1,
    senderId: 'me',
    content: '네 좋아요. 몇 시에 볼까요?',
    createdAt: ago(20),
    deleted: false,
  },
  {
    id: 2,
    roomId: 1,
    senderId: 'u2',
    content: '일정 공유한 거 봤어요! 애월은 점심으로 넣으면 좋겠어요.',
    createdAt: ago(35),
    deleted: false,
  },
  {
    id: 1,
    roomId: 1,
    senderId: 'u2',
    content: '안녕하세요, 제주 일정 같이 짜요.',
    createdAt: ago(60),
    deleted: false,
  },
];

const respond = (path: string, method: string): unknown | undefined => {
  // 여행기(피드)
  if (/\/api\/feed\/posts\/\d+\/comments$/.test(path)) return comments(11);
  if (/\/api\/feed\/posts\/hot$/.test(path)) return [];
  if (/\/api\/feed\/posts\/regions$/.test(path)) return [];
  if (/\/api\/feed\/posts\/\d+$/.test(path) && method === 'get')
    return FEED_POST;
  if (/\/api\/feed\/posts$/.test(path) && method === 'get')
    return page([
      summary(12, {
        category: 'feed',
        title: '전주 한옥마을 하루 코스',
        location: '제주',
        durationDays: 1,
        forks: 4,
      }),
      summary(13, {
        category: 'feed',
        title: '강릉 바다 보이는 카페 투어',
        location: '제주',
        durationDays: 2,
        forks: 9,
      }),
      summary(14, {
        category: 'feed',
        title: '부산 미식 3일',
        location: '제주',
        durationDays: 3,
        forks: 21,
      }),
    ]);
  // 커뮤니티
  if (/\/api\/community\/posts\/\d+\/comments$/.test(path)) return comments(1);
  if (/\/api\/community\/posts\/hot$/.test(path)) return [];
  if (/\/api\/community\/posts\/\d+$/.test(path) && method === 'get')
    return FREE_POST;
  if (/\/api\/community\/posts$/.test(path) && method === 'get')
    return page([
      summary(2, {
        title: '성산일출봉 근처 주차 팁 있을까요?',
        author: '오유진',
        level: 1,
        likes: 3,
        comments: 2,
        views: 96,
        createdAt: ago(2),
      }),
      summary(3, {
        title: '9월 마지막 주 부산 같이 가실 분',
        author: '문지호',
        level: 5,
        likes: 18,
        comments: 31,
        views: 720,
        createdAt: ago(1500),
      }),
      summary(4, {
        title: '전주 한옥마을 하루 코스 공유해요',
        author: '한옥사랑',
        level: 2,
        likes: 27,
        comments: 9,
        views: 1200,
        createdAt: ago(3000),
      }),
    ]);
  // 일정 요청
  if (/\/api\/collaboration-requests\/pending$/.test(path))
    return {
      requests: [
        {
          collaborationRequestId: 1,
          senderId: 'u5',
          senderNickname: '한서준',
          planId: 'p1',
          planName: '제주 2박 3일',
          type: 'INVITE',
        },
        {
          collaborationRequestId: 2,
          senderId: 'u2',
          senderNickname: '오유진',
          planId: 'p2',
          planName: '부산 먹방 여행',
          type: 'REQUEST',
        },
      ],
    };
  // 소셜·쪽지
  if (/\/api\/social\/friends$/.test(path))
    return {
      items: [user('u2', '오유진'), user('u3', '문지호'), user('u4', '이하늘')],
      totalElements: 3,
    };
  if (/\/api\/social\/friend-requests$/.test(path) && method === 'get')
    return {
      items: [
        { id: 1, requester: user('u5', '한서준'), createdAt: ago(300) },
        { id: 2, requester: user('u6', '바다좋아'), createdAt: ago(900) },
      ],
      totalElements: 2,
    };
  if (/\/api\/social\/chat\/rooms$/.test(path) && method === 'get')
    return {
      items: [
        ROOM,
        {
          roomId: 2,
          partner: user('u3', '문지호'),
          lastMessage: '사진 보내드릴게요',
          lastMessageAt: ago(1500),
          unreadCount: 0,
        },
      ],
      totalElements: 2,
    };
  if (/\/api\/social\/chat\/rooms$/.test(path) && method === 'post')
    return ROOM;
  if (
    /\/api\/social\/chat\/rooms\/\d+\/messages/.test(path) &&
    method === 'get'
  )
    return { messages: MESSAGES, hasMore: false };
  if (/\/api\/social\/chat\/rooms\/\d+\/read$/.test(path)) return {};
  if (/\/api\/social\/users\/search/.test(path))
    return { items: [], totalElements: 0 };
  return undefined;
};

let installed = false;

/** 가짜 서버를 켜고, 로그인한 사용자도 예시 값으로 채운다. */
export function installMockApi() {
  useAuthStore.setState({ user: ME });
  if (installed) return;
  installed = true;
  axios.defaults.adapter = async config => {
    const full = String(config.url ?? '');
    const path = full.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    const data = respond(path, String(config.method ?? 'get').toLowerCase());
    if (data === undefined) {
      const error: any = new Error(`예시 응답이 없는 주소: ${path}`);
      error.config = config;
      error.response = { status: 404, data: {}, headers: {}, config };
      throw error;
    }
    return {
      data,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
      request: {},
    };
  };
}
