import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  HomeScreenView,
  type HomeScreenViewProps,
} from '../features/home/screens/HomeScreen.view';
import { formatMonthDayWeekday } from '../utils/timeUtils';

const noop = () => {};

// 홈 화면이 실제로 만드는 기간 글과 같은 모양.
const period = (start: Date, end: Date) =>
  `${formatMonthDayWeekday(start)} ~ ${formatMonthDayWeekday(end)}`;

const START = new Date('2026-12-19T00:00:00');
const END = new Date('2026-12-21T00:00:00');

// 입력을 모두 마친 폼. 화면이 계산하는 글자는 같은 방식으로 만들어 넘긴다.
const FILLED = {
  destination: '제주',
  startDate: START,
  endDate: END,
  dateText: period(START, END),
  adults: 2,
  children: 1,
  paxText: '성인 2명, 어린이 1명',
  isFormValid: true,
};

const INVITATIONS = [
  { requestId: 1, senderNickname: '한서준', planName: '제주 2박 3일' },
  { requestId: 2, senderNickname: '오유진', planName: '부산 먹방 여행' },
];

const BASE_ARGS: HomeScreenViewProps = {
  nickname: '민영',
  email: 'minyeong@planmate.app',
  pendingRequestsCount: 0,
  destination: '',
  dateText: '',
  paxText: '',
  isFormValid: false,
  isSearchModalVisible: false,
  isCalendarVisible: false,
  isPaxModalVisible: false,
  isNotificationModalVisible: false,
  pendingRequestList: [],
  startDate: null,
  endDate: null,
  adults: 1,
  children: 0,
  onNotificationPress: action('알림 열기'),
  onNavigateProfile: action('마이페이지 이동'),
  onOpenSearchModal: action('여행지 모달 열기'),
  onCloseSearchModal: noop,
  onSelectLocation: action('여행지 선택'),
  onOpenCalendar: action('기간 모달 열기'),
  onCloseCalendar: noop,
  onConfirmCalendar: action('기간 확정'),
  onOpenPaxModal: action('인원 모달 열기'),
  onClosePaxModal: noop,
  onConfirmPax: action('인원 확정'),
  onCreateItinerary: action('일정 생성'),
  onSelectSpot: action('명소 선택'),
  onCloseNotificationModal: noop,
  onAcceptNotification: action('초대 수락'),
  onRejectNotification: action('초대 거절'),
};

type HomeInitial = {
  filled?: boolean;
  search?: boolean;
  calendar?: boolean;
  pax?: boolean;
  notification?: boolean;
};

/**
 * 홈 화면의 창(여행지·기간·인원·알림)을 실제로 열고 닫고 고를 수 있게 하는 틀.
 * 고른 값은 화면 글자에 바로 반영되고, 초대는 수락·거절하면 목록에서 빠진다.
 */
function HomeHarness({ initial = {} }: { initial?: HomeInitial }) {
  const [destination, setDestination] = useState(
    initial.filled ? FILLED.destination : '',
  );
  const [startDate, setStartDate] = useState<Date | null>(
    initial.filled ? START : null,
  );
  const [endDate, setEndDate] = useState<Date | null>(
    initial.filled ? END : null,
  );
  const [adults, setAdults] = useState(initial.filled ? FILLED.adults : 1);
  const [children, setChildren] = useState(
    initial.filled ? FILLED.children : 0,
  );
  const [paxChosen, setPaxChosen] = useState(Boolean(initial.filled));
  const [searchOpen, setSearchOpen] = useState(Boolean(initial.search));
  const [calendarOpen, setCalendarOpen] = useState(Boolean(initial.calendar));
  const [paxOpen, setPaxOpen] = useState(Boolean(initial.pax));
  const [notiOpen, setNotiOpen] = useState(Boolean(initial.notification));
  const [invitations, setInvitations] = useState(
    initial.notification ? INVITATIONS : [],
  );

  const dateText = startDate && endDate ? period(startDate, endDate) : '';
  const paxText = paxChosen
    ? `성인 ${adults}명${children > 0 ? `, 어린이 ${children}명` : ''}`
    : '';
  const remove = (id: number) =>
    setInvitations(list => list.filter(item => item.requestId !== id));

  const props: HomeScreenViewProps = {
    ...BASE_ARGS,
    destination,
    dateText,
    paxText,
    startDate,
    endDate,
    adults,
    children,
    isFormValid: Boolean(destination && dateText && paxText),
    isSearchModalVisible: searchOpen,
    isCalendarVisible: calendarOpen,
    isPaxModalVisible: paxOpen,
    isNotificationModalVisible: notiOpen,
    pendingRequestsCount: invitations.length,
    pendingRequestList: invitations,
    onNotificationPress: () => setNotiOpen(true),
    onCloseNotificationModal: () => setNotiOpen(false),
    onAcceptNotification: remove,
    onRejectNotification: remove,
    onOpenSearchModal: () => setSearchOpen(true),
    onCloseSearchModal: () => setSearchOpen(false),
    onSelectLocation: location => {
      setDestination(location);
      setSearchOpen(false);
    },
    onOpenCalendar: () => setCalendarOpen(true),
    onCloseCalendar: () => setCalendarOpen(false),
    onConfirmCalendar: dates => {
      setStartDate(dates.startDate);
      setEndDate(dates.endDate);
      setCalendarOpen(false);
    },
    onOpenPaxModal: () => setPaxOpen(true),
    onClosePaxModal: () => setPaxOpen(false),
    onConfirmPax: pax => {
      setAdults(pax.adults);
      setChildren(pax.children);
      setPaxChosen(true);
      setPaxOpen(false);
    },
  };

  return <HomeScreenView {...props} />;
}

const meta = {
  title: '02. 홈/01. 일정 생성',
  component: HomeHarness,
  // 홈 상단바가 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof HomeHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Empty: Story = {
  name: '01. 빈 상태 (전국 명소 섞어 보여줌)',
};

export const Case02Filled: Story = {
  name: '02. 입력 완료 (제주, 만들기 가능)',
  args: { initial: { filled: true } },
};

export const Case03SearchModal: Story = {
  name: '03. 여행지 고르는 창',
  args: { initial: { search: true } },
};

export const Case04Calendar: Story = {
  name: '04. 기간 고르는 창',
  args: { initial: { filled: true, calendar: true } },
};

export const Case05Pax: Story = {
  name: '05. 인원 고르는 창',
  args: { initial: { filled: true, pax: true } },
};

export const Case06Notification: Story = {
  name: '06. 알림 (초대 2건)',
  args: { initial: { notification: true } },
};
