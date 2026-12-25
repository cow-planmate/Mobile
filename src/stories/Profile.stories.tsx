import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import { useQueryClient } from '@tanstack/react-query';
import ProfileScreenView from '../features/auth/screens/ProfileScreen.view';
import { checklistKeys } from '../features/itinerary/hooks/useChecklistQueries';
import {
  CommunityComment,
  CommunityPostSummary,
} from '../features/community/types';

const noop = () => {};

// 시안과 같은 값으로 채운다. 날짜는 오늘 기준으로 잡아 D-day가 시안과 비슷하게 나온다.
const dot = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}.${mm}.${dd}`;
};

const USER = {
  name: '민영',
  email: 'traveler@example.com',
  profileImageUrl: '',
  profilePublic: true,
  birthdate: '',
  gender: '남성',
  socialLogin: false,
  preferredThemes: [
    { preferredThemeId: 1, preferredThemeName: '바다', category: 'ATTRACTION' },
    {
      preferredThemeId: 2,
      preferredThemeName: '산책로',
      category: 'ATTRACTION',
    },
    { preferredThemeId: 3, preferredThemeName: '한식', category: 'RESTAURANT' },
    { preferredThemeId: 4, preferredThemeName: '카페', category: 'RESTAURANT' },
  ],
  myPlans: [
    {
      planId: 'p-gangneung',
      planName: '강릉 바다 여행',
      isShared: false,
      startDate: dot(18),
      endDate: dot(20),
    },
    {
      planId: 'p-jeju',
      planName: '제주 가족 여행',
      isShared: true,
      startDate: dot(53),
      endDate: dot(56),
    },
    {
      planId: 'p-gyeongju',
      planName: '경주 효도 여행',
      isShared: false,
      startDate: dot(-70),
      endDate: dot(-68),
    },
    {
      planId: 'p-busan',
      planName: '부산 당일치기',
      isShared: true,
      startDate: dot(-120),
      endDate: dot(-120),
    },
  ],
};

const post = (
  id: number,
  category: string,
  title: string,
  createdAt: string,
  likes: number,
  comments: number,
): CommunityPostSummary =>
  ({
    id,
    userId: 'me',
    category,
    title,
    author: '민영',
    level: 3,
    likes,
    dislikes: 0,
    comments,
    views: 100,
    createdAt,
    createdAtIso: '2026-11-20T09:00:00Z',
  } as CommunityPostSummary);

const comment = (
  id: number,
  postTitle: string,
  content: string,
  createdAt: string,
): CommunityComment => ({
  id,
  postId: id,
  userId: 'me',
  author: '민영',
  level: 3,
  content,
  postTitle,
  createdAt,
  createdAtIso: '2026-11-20T09:00:00Z',
});

const page = <T,>(items: T[]) => ({ items, totalElements: items.length });

const checklist = (planId: string, done: number, total: number) =>
  Array.from({ length: total }, (_, i) => ({
    id: `${planId}-${i}`,
    planId,
    isChecked: i < done,
    content: `준비물 ${i + 1}`,
  }));

// 화면이 서버에서 받는 값을 스토리에서는 캐시에 미리 넣어 둔다.
function Seeded({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  useState(() => {
    queryClient.setQueryData(
      checklistKeys.scope('p-gangneung', 'personal'),
      checklist('p-gangneung', 3, 8),
    );
    queryClient.setQueryData(checklistKeys.scope('p-gangneung', 'shared'), []);
    queryClient.setQueryData(
      checklistKeys.scope('p-jeju', 'personal'),
      checklist('p-jeju', 0, 5),
    );
    queryClient.setQueryData(checklistKeys.scope('p-jeju', 'shared'), []);
    queryClient.setQueryData(
      ['community', 'me', 'posts', 'feed', 6],
      page([
        post(
          1,
          'feed',
          '바다 보고 커피 마시는 강릉 2박 3일',
          '2026.11.28',
          24,
          8,
        ),
        post(
          2,
          'feed',
          '불국사부터 황리단길까지 부모님과 경주 반나절',
          '2026.10.06',
          9,
          2,
        ),
      ]),
    );
    queryClient.setQueryData(
      ['feed', 'me', 'comments', 6],
      page([
        comment(
          11,
          '정동진 해돋이 보고 오는 1박 2일',
          '해 뜨는 시간 맞추려면 첫차를 타야 하나요?',
          '2026.11.20',
        ),
        comment(
          12,
          'KTX 타고 다녀온 강릉 커피·경포호 루트',
          '안목해변 카페 이름이 궁금해요!',
          '2026.11.12',
        ),
      ]),
    );
    queryClient.setQueryData(
      ['community', 'me', 'posts', 'all', 8],
      page([
        post(
          21,
          'qna',
          '강릉 1박 2일 뚜벅이 코스 추천해 주세요',
          '1시간 전',
          3,
          7,
        ),
        post(
          22,
          'free',
          '일정표 같이 짜는 기능 친구들이랑 써보니 편하네요',
          '2026.11.22',
          23,
          3,
        ),
      ]),
    );
    queryClient.setQueryData(['community', 'me', 'liked', 'all', 8], page([]));
    queryClient.setQueryData(
      ['community', 'me', 'comments', 8],
      page([
        comment(
          31,
          '혼자 떠난 북촌 반나절 산책 후기',
          '평일 오전이 정말 한산하더라고요. 저도 가 볼게요.',
          '2026.11.25',
        ),
      ]),
    );
    return null;
  });
  return <>{children}</>;
}

const meta = {
  title: '05. 마이페이지/01. 마이페이지',
  component: ProfileScreenView,
  parameters: { noSafeArea: true },
  decorators: [
    (Story: React.ComponentType) => (
      <Seeded>
        <Story />
      </Seeded>
    ),
  ],
  args: {
    loading: false,
    loadError: false,
    onRetryLoad: action('다시 시도'),
    user: USER,
    isThemeModalVisible: false,
    setThemeModalVisible: noop,
    isPasswordModalVisible: false,
    setPasswordModalVisible: noop,
    handleUpdateNickname: async () => {},
    handleUpdateBirthdate: async () => {},
    handleUpdateGender: async () => {},
    handleUpdateTheme: noop,
    handleUpdatePassword: noop,
    handleResign: action('회원탈퇴'),
    handleLogout: action('로그아웃'),
    onRenamePlan: async () => {},
    onChangeProfileImage: async () => {},
    onDeleteProfileImage: async () => {},
    isProfileImageUpdating: false,
  },
} satisfies Meta<typeof ProfileScreenView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Case01Profile: Story = { name: '01. 첫 화면' };

// 일정 화면에서 넘어오는 길과 같이 일정 페이지가 처음부터 열린다.
export const Case02Travel: Story = {
  name: '02. 일정 페이지 (전체 보기)',
  args: { scrollToItinerary: true },
};

// 불러오는 중에 보이는 뼈대. 1초가 지나야 보인다.
export const Case03Loading: Story = {
  name: '03. 불러오는 중 (첫 화면)',
  args: { loading: true },
};

export const Case04LoadingTrips: Story = {
  name: '04. 불러오는 중 (일정 페이지)',
  args: { loading: true, scrollToItinerary: true },
};
