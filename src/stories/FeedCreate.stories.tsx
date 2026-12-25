import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  FeedCreateScreenView,
  type FeedCreateScreenViewProps,
} from '../features/community/screens/FeedCreateScreen.view';
import { FEED_PLAN } from './harness/fixtures';

type Initial = Partial<FeedCreateScreenViewProps>;

const noop = () => {};

/** 여행기 쓰기 화면을 서버 없이 보는 틀. 제목·일정 고르기·창 열고 닫기가 움직인다. */
function FeedCreateHarness({ initial = {} }: { initial?: Initial }) {
  const [title, setTitle] = useState(initial.title ?? '');
  const [planModal, setPlanModal] = useState(initial.isPlanModalOpen ?? false);
  const [regionModal, setRegionModal] = useState(false);
  const [region, setRegion] = useState(initial.region ?? '제주');
  const [search, setSearch] = useState('');
  const [includeMemo, setIncludeMemo] = useState(true);
  const [days, setDays] = useState(initial.travelDays ?? 3);

  const props: FeedCreateScreenViewProps = {
    isEditMode: false,
    screenInsets: { paddingTop: 44 },
    onBack: action('뒤로'),
    title,
    onChangeTitle: setTitle,
    isHydrating: false,
    thumbnailFile: null,
    thumbnailUrl: '',
    onSelectThumbnail: action('대표 사진 고르기'),
    isSubmitting: false,
    ownedPlans: [FEED_PLAN.plan],
    isPlanModalOpen: planModal,
    onOpenPlanModal: () => setPlanModal(true),
    onClosePlanModal: () => setPlanModal(false),
    isProfileLoading: false,
    isProfileError: false,
    onRefetchProfile: noop,
    onRefetchPost: noop,
    destinationLabel: '제주',
    snapshot: null,
    onOpenRegionModal: () => setRegionModal(true),
    isRegionModalOpen: regionModal,
    onCloseRegionModal: () => setRegionModal(false),
    region,
    onSelectRegion: value => {
      setRegion(value);
      setRegionModal(false);
    },
    travelDays: days,
    travelNights: days - 1,
    onDecreaseDay: () => setDays(d => Math.max(1, d - 1)),
    onIncreaseDay: () => setDays(d => d + 1),
    includeMemo,
    onToggleIncludeMemo: () => setIncludeMemo(v => !v),
    onRemoveSnapshot: action('일정 빼기'),
    durationLabel: `${days - 1}박 ${days}일`,
    previewDays: [],
    initialHtml: '',
    onChangeContentHtml: noop,
    onBodyImageUploaded: noop,
    planSearch: search,
    onChangePlanSearch: setSearch,
    filteredPlans: [FEED_PLAN.plan],
    loadingPlanId: null,
    onSelectPlan: action('일정 고르기'),
    isSubmitBlocked: !title,
    onSubmit: action('등록'),
    isPendingSubmit: false,
    ...initial,
  };

  return <FeedCreateScreenView {...props} />;
}

const meta = {
  title: '04. 커뮤니티/06. 여행기 쓰기',
  component: FeedCreateHarness,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof FeedCreateHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Empty: Story = {
  name: '01. 처음 화면 (일정 미선택)',
};

export const Case02WithPlan: Story = {
  name: '02. 일정을 가져온 상태',
  args: {
    initial: {
      title: '제주 한 바퀴, 렌터카 없이 뚜벅이로 다녀온 2박 3일',
      snapshot: FEED_PLAN.snapshot,
      previewDays: FEED_PLAN.snapshot.itinerary.days,
      durationLabel: '2박 3일',
    },
  },
};

export const Case03PlanModal: Story = {
  name: '03. 일정 고르는 창',
  args: { initial: { isPlanModalOpen: true } },
};

export const Case04Loading: Story = {
  name: '04. 불러오는 중',
  args: { initial: { isProfileLoading: true } },
};

export const Case05LoadError: Story = {
  name: '05. 불러오기 실패',
  args: { initial: { isProfileError: true } },
};
