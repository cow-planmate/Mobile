import React, { useRef, useState } from 'react';
import type { ScrollView } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import ItineraryViewScreenView, {
  type ItineraryViewScreenViewProps,
} from '../features/itinerary/screens/ItineraryViewScreen.view';
import { DAYS } from './harness/fixtures';

type Initial = Partial<ItineraryViewScreenViewProps>;

/** 일정 보기 화면을 서버 없이 보는 틀. 일차를 고르고 지도·공유·준비 창을 열고 닫을 수 있다. */
function ItineraryViewHarness({ initial = {} }: { initial?: Initial }) {
  const [index, setIndex] = useState(initial.selectedDayIndex ?? 0);
  const [map, setMap] = useState(false);
  const [share, setShare] = useState(false);
  const [checklist, setChecklist] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const props: ItineraryViewScreenViewProps = {
    days: DAYS,
    selectedDayIndex: index,
    setSelectedDayIndex: setIndex,
    isMapVisible: map,
    setMapVisible: setMap,
    isShareModalVisible: share,
    setShareModalVisible: setShare,
    isChecklistVisible: checklist,
    setChecklistVisible: setChecklist,
    isPlanOwner: true,
    scrollRef,
    goBack: action('뒤로'),
    handleEdit: action('편집'),
    onAddToEmptyDay: action('장소 넣기'),
    planId: undefined,
    weatherMap: {},
    tripName: '제주 2박 3일',
    destination: '제주도',
    isWeatherLoading: false,
    isWaitingWeather: false,
    loadError: false,
    onRetryLoad: action('다시 불러오기'),
    ...initial,
  };

  return <ItineraryViewScreenView {...props} />;
}

const meta = {
  title: '03. 일정/02. 일정 보기',
  component: ItineraryViewHarness,
  parameters: { noSafeArea: true },
} satisfies Meta<typeof ItineraryViewHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Owner: Story = {
  name: '01. 내 일정 (1일차)',
};

export const Case02EmptyDay: Story = {
  name: '02. 비어 있는 날 (2일차)',
  args: { initial: { selectedDayIndex: 1 } },
};

export const Case03Guest: Story = {
  name: '03. 남의 일정 (편집 버튼 없음)',
  args: { initial: { isPlanOwner: false } },
};

export const Case04Waiting: Story = {
  name: '04. 날씨 기다리는 중',
  args: { initial: { isWaitingWeather: true, isWeatherLoading: true } },
};

export const Case05LoadError: Story = {
  name: '05. 불러오기 실패',
  args: { initial: { loadError: true } },
};
