import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import SocialScreen from '../features/social/screens/SocialScreen';
import NotificationScreen from '../features/notification/screens/NotificationScreen';
import ChatScreen from '../features/social/screens/ChatScreen';
import RouteHarness from './harness/RouteHarness';

const meta = {
  title: '06. 소셜/01. 친구·쪽지',
  component: SocialScreen,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof SocialScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Social: Story = {
  name: '01. 친구·받은 요청·쪽지함',
  render: () => <RouteHarness name="Social" component={SocialScreen} />,
};

export const Case02Chat: Story = {
  name: '02. 쪽지 대화',
  render: () => (
    <RouteHarness
      name="Chat"
      component={ChatScreen}
      params={{ userId: 'u2', nickname: '오유진' }}
    />
  ),
};

export const Case03Notification: Story = {
  name: '03. 알림',
  render: () => (
    <RouteHarness name="Notification" component={NotificationScreen} />
  ),
};
