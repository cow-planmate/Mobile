import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import FeedDetailScreen from '../features/community/screens/FeedDetailScreen';
import RouteHarness from './harness/RouteHarness';

const meta = {
  title: '04. 커뮤니티/05. 여행기 상세',
  component: FeedDetailScreen,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof FeedDetailScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Detail: Story = {
  name: '01. 코스 + 댓글',
  render: () => (
    <RouteHarness
      name="FeedDetail"
      component={FeedDetailScreen}
      params={{ postId: 11 }}
    />
  ),
};

export const Case02NotFound: Story = {
  name: '02. 없는 글 (불러오기 실패)',
  render: () => (
    <RouteHarness
      name="FeedDetail"
      component={FeedDetailScreen}
      params={{ postId: 999999 }}
    />
  ),
};
