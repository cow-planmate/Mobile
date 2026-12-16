import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import PostCreateScreen from '../features/community/screens/PostCreateScreen';
import RouteHarness from './harness/RouteHarness';

const meta = {
  title: '04. 커뮤니티/04. 게시글 쓰기',
  component: PostCreateScreen,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof PostCreateScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Free: Story = {
  name: '01. 새 글 (자유게시판)',
  render: () => (
    <RouteHarness
      name="CommunityCreate"
      component={PostCreateScreen}
      params={{ category: 'free' }}
    />
  ),
};

export const Case02Qna: Story = {
  name: '02. 새 글 (질문게시판)',
  render: () => (
    <RouteHarness
      name="CommunityCreate"
      component={PostCreateScreen}
      params={{ category: 'qna' }}
    />
  ),
};

export const Case03Edit: Story = {
  name: '03. 글 수정',
  render: () => (
    <RouteHarness
      name="CommunityCreate"
      component={PostCreateScreen}
      params={{ postId: 1 }}
    />
  ),
};
