import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { FlatList, TouchableOpacity } from 'react-native';
import { HomeScreenView, HomeScreenViewProps } from '../HomeScreen.view';

jest.mock('react-native-fast-image', () => {
  const R = require('react');
  const { View } = require('react-native');
  const FastImageView = (props: any) => R.createElement(View, props);
  FastImageView.resizeMode = { cover: 'cover', contain: 'contain' };
  return FastImageView;
});

jest.mock('../../../../components/common', () => {
  const R = require('react');
  const { View } = require('react-native');
  const stub = (testID: string) => (props: any) =>
    R.createElement(View, { testID, ...props });
  return {
    Header: stub('header'),
    CalendarModal: stub('calendarModal'),
    SearchLocationModal: stub('searchModal'),
    NotificationModal: stub('notificationModal'),
  };
});

// 추천 사진은 무작위로 뽑히므로 순서를 고정한다.
jest.mock('../../constants/regionSpots', () => ({
  getShowcaseSpots: () => [
    { place: '경포호', region: '강릉', image: 1 },
    { place: '불국사', region: '경주', image: 2 },
  ],
  getRegionSpots: (region: string) =>
    region === '경주'
      ? [
          { place: '첨성대', image: 3 },
          { place: '불국사', image: 2 },
          { place: '동궁과 월지', image: 4 },
        ]
      : [],
  hasRegionSpots: (region: string) => region === '경주',
}));

const baseProps = (
  overrides?: Partial<HomeScreenViewProps>,
): HomeScreenViewProps => ({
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
  onCloseNotificationModal: jest.fn(),
  onAcceptNotification: jest.fn(),
  onRejectNotification: jest.fn(),
  onNotificationPress: jest.fn(),
  onNavigateProfile: jest.fn(),
  onOpenSearchModal: jest.fn(),
  onCloseSearchModal: jest.fn(),
  onSelectLocation: jest.fn(),
  onOpenCalendar: jest.fn(),
  onCloseCalendar: jest.fn(),
  onConfirmCalendar: jest.fn(),
  onOpenPaxModal: jest.fn(),
  onClosePaxModal: jest.fn(),
  onConfirmPax: jest.fn(),
  onCreateItinerary: jest.fn(),
  ...overrides,
});

describe('추천 명소에서 여기로 정하기', () => {
  beforeAll(() => jest.useFakeTimers());
  afterEach(() => jest.clearAllTimers());
  afterAll(() => jest.useRealTimers());

  it('고른 명소가 그 지역 목록의 첫 장이 되어 사진이 바뀌지 않는다', () => {
    const onSelectSpot = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <HomeScreenView {...baseProps({ onSelectSpot })} />,
      );
    });

    // 둘째 장(불국사)으로 넘긴 뒤 고른다
    const photo = renderer.root
      .findAllByType(TouchableOpacity)
      .find(t => t.props.accessibilityLabel === '경포호 사진, 다음 명소 보기');
    ReactTestRenderer.act(() => photo!.props.onPress());
    const pick = renderer.root
      .findAllByType(TouchableOpacity)
      .find(t => String(t.props.accessibilityLabel).startsWith('여기로 정하기'));
    ReactTestRenderer.act(() => pick!.props.onPress());
    expect(onSelectSpot).toHaveBeenCalledWith(
      expect.objectContaining({ place: '불국사', region: '경주' }),
    );

    // 화면 위쪽이 여행지를 '경주'로 정해 다시 그린다
    ReactTestRenderer.act(() => {
      renderer.update(
        <HomeScreenView {...baseProps({ onSelectSpot, destination: '경주' })} />,
      );
    });
    const places = renderer.root
      .findByType(FlatList)
      .props.data.map((s: any) => s.place);
    expect(places).toEqual(['불국사', '첨성대', '동궁과 월지']);
  });

  it('검색으로 고른 경우에는 그 지역의 원래 순서를 따른다', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(
        <HomeScreenView {...baseProps()} />,
      );
    });
    ReactTestRenderer.act(() => {
      renderer.update(<HomeScreenView {...baseProps({ destination: '경주' })} />);
    });
    const places = renderer.root
      .findByType(FlatList)
      .props.data.map((s: any) => s.place);
    expect(places).toEqual(['첨성대', '불국사', '동궁과 월지']);
  });
});
