import type { Day } from '../../features/itinerary/contexts/ItineraryContext';

/** 몇 분 전 시각을 ISO로. 서버 응답의 createdAt을 흉내 낸다. */
export const ago = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

export const ME = {
  userId: 'me',
  email: 'minyeong@planmate.app',
  nickname: '민영',
};

export const DAYS: Day[] = [
  {
    dayNumber: 1,
    date: new Date('2026-12-19T00:00:00'),
    startTime: '09:00:00',
    endTime: '22:00:00',
    places: [
      {
        id: '1',
        name: '제주국제공항',
        address: '제주특별자치도 제주시 공항로 2',
        startTime: '09:30:00',
        endTime: '10:30:00',
        latitude: 33.5113,
        longitude: 126.493,
        category: '교통',
        type: '관광지',
        categoryId: 0,
        imageUrl: '',
      },
      {
        id: '2',
        name: '애월 카페거리',
        address: '제주특별자치도 제주시 애월읍 애월리',
        startTime: '11:30:00',
        endTime: '13:00:00',
        latitude: 33.4623,
        longitude: 126.3106,
        category: '음식점',
        type: '식당',
        categoryId: 2,
        imageUrl: '',
      },
      {
        id: '3',
        name: '협재 해수욕장',
        address: '제주특별자치도 제주시 한림읍 협재리',
        startTime: '14:00:00',
        endTime: '16:00:00',
        latitude: 33.394,
        longitude: 126.239,
        category: '관광지',
        type: '관광지',
        categoryId: 0,
        imageUrl: '',
      },
    ],
  },
  {
    dayNumber: 2,
    date: new Date('2026-12-20T00:00:00'),
    startTime: '09:00:00',
    endTime: '21:00:00',
    places: [],
  },
  {
    dayNumber: 3,
    date: new Date('2026-12-21T00:00:00'),
    startTime: '09:00:00',
    endTime: '21:00:00',
    places: [],
  },
] as Day[];

/** 여행기 쓰기 화면에서 가져올 내 일정 하나와, 그 일정으로 만든 코스. */
export const FEED_PLAN = {
  plan: {
    planId: 'p1',
    planName: '제주 2박 3일',
    isShared: false,
    startDate: '2026-12-19',
    endDate: '2026-12-21',
  },
  snapshot: {
    planId: 'p1',
    planName: '제주 2박 3일',
    destinationName: '제주',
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
            },
            {
              time: '11:30',
              endTime: '13:00',
              place: '애월 카페거리',
              category: '음식점',
            },
            {
              time: '14:00',
              endTime: '16:00',
              place: '협재 해수욕장',
              category: '관광지',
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
            },
          ],
        },
      ],
    },
  },
};
