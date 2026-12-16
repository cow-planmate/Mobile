import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import ShareModal from '../components/modals/ShareModal';
import SearchLocationModal from '../components/modals/SearchLocationModal';
import CalendarModal from '../components/modals/CalendarModal';
import Reopen from './harness/Reopen';

const meta = {
  title: '07. 창/03. 공유·검색·달력 창',
  parameters: { noSafeArea: true },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Share: Story = {
  name: '01. 일정 공유 창 (내 일정)',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <ShareModal
          visible={visible}
          onClose={close}
          planId="plan-1"
          isMock
          isOwner
        />
      )}
    </Reopen>
  ),
};

export const Case02ShareGuest: Story = {
  name: '02. 일정 공유 창 (남의 일정)',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <ShareModal visible={visible} onClose={close} planId="plan-1" isMock />
      )}
    </Reopen>
  ),
};

export const Case03Search: Story = {
  name: '03. 여행지 검색 창',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <SearchLocationModal
          visible={visible}
          onClose={close}
          onSelect={action('여행지 선택')}
        />
      )}
    </Reopen>
  ),
};

export const Case04SearchSelected: Story = {
  name: '04. 여행지 검색 창 (제주 선택됨)',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <SearchLocationModal
          visible={visible}
          onClose={close}
          onSelect={action('여행지 선택')}
          currentValue="제주"
        />
      )}
    </Reopen>
  ),
};

export const Case05Calendar: Story = {
  name: '05. 기간 달력 창',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <CalendarModal
          visible={visible}
          onClose={close}
          onConfirm={action('기간 확정')}
        />
      )}
    </Reopen>
  ),
};

export const Case06CalendarRange: Story = {
  name: '06. 기간 달력 창 (기간 선택됨)',
  render: () => (
    <Reopen>
      {(visible, close) => (
        <CalendarModal
          visible={visible}
          onClose={close}
          onConfirm={action('기간 확정')}
          initialStartDate={new Date('2026-12-19T00:00:00')}
          initialEndDate={new Date('2026-12-21T00:00:00')}
        />
      )}
    </Reopen>
  ),
};
