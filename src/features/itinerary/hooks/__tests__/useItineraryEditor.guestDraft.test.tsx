import React from 'react';
import Toast from 'react-native-toast-message';
import renderer, { act } from 'react-test-renderer';
import axios from 'axios';
import { useItineraryEditor } from '../useItineraryEditor';

const mockSetDays = jest.fn();
const mockUpdatePlaceTimes = jest.fn();
let mockDays: any[] = [];
const mockLoadGuestDraft = jest.fn<Promise<unknown>, []>();

jest.mock('../../contexts/ItineraryContext', () => ({
  useItinerary: () => ({
    days: mockDays,
    setDays: mockSetDays,
    resetItinerary: jest.fn(),
    deletePlaceFromDay: jest.fn(),
    addPlaceToDay: jest.fn(),
    updatePlaceTimes: mockUpdatePlaceTimes,
    lastAddedPlaceId: null,
    setLastAddedPlaceId: jest.fn(),
  }),
  isFetchAtLeastAsComplete: jest.fn(() => true),
}));

jest.mock('../../utils/guestDraft', () => ({
  ...jest.requireActual('../../utils/guestDraft'),
  loadGuestDraft: () => mockLoadGuestDraft(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ removeQueries: jest.fn() }),
}));

jest.mock('axios', () => ({
  get: jest.fn(),
  isCancel: jest.fn(() => false),
}));

jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));

const mockedAxios = axios as jest.Mocked<typeof axios>;

let hookResult: ReturnType<typeof useItineraryEditor>;

const Harness = ({ params }: { params: Record<string, unknown> }) => {
  hookResult = useItineraryEditor({ params }, {});
  return null;
};

const draft = {
  version: 1,
  planName: '내 제주 여행',
  destination: '제주도',
  destinationId: 3,
  adults: 2,
  children: 0,
  days: [
    {
      date: '2026-12-01',
      startTime: '09:00:00',
      endTime: '20:00:00',
      places: [
        {
          id: 'temp_1',
          name: '성산일출봉',
          type: '관광지',
          startTime: '10:00',
          endTime: '12:00',
          address: '',
          imageUrl: '',
          latitude: 0,
          longitude: 0,
        },
      ],
    },
    { date: '2026-12-02', places: [] },
  ],
  updatedAt: 1,
};

describe('useItineraryEditor 비회원 임시 일정', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('보관함의 날짜·장소·이름을 불러오고 서버는 부르지 않는다', async () => {
    mockLoadGuestDraft.mockResolvedValue(draft);
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Harness params={{ isDraft: true, startDate: '2026-12-01', endDate: '2026-12-02' }} />,
      );
    });

    expect(mockedAxios.get).not.toHaveBeenCalled();
    const loaded = mockSetDays.mock.calls[0][0];
    expect(loaded).toHaveLength(2);
    expect(loaded[0].places[0].name).toBe('성산일출봉');
    expect(loaded[1].date.getDate()).toBe(2);
    expect(hookResult.tripName).toBe('내 제주 여행');
    expect(hookResult.isInitialPlanLoading).toBe(false);
    act(() => tree.unmount());
  });

  it('보관함이 비어 있으면 넘겨받은 날짜로 빈 일정을 만든다', async () => {
    mockLoadGuestDraft.mockResolvedValue(null);
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Harness params={{ isDraft: true, startDate: '2026-12-01', endDate: '2026-12-03' }} />,
      );
    });

    expect(mockedAxios.get).not.toHaveBeenCalled();
    expect(mockSetDays.mock.calls[0][0]).toHaveLength(3);
    act(() => tree.unmount());
  });

  it('임시 일정이 아니고 번호도 없으면 보관함을 읽지 않는다', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Harness params={{ startDate: '2026-12-01', endDate: '2026-12-01' }} />,
      );
    });

    expect(mockLoadGuestDraft).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});

describe('장소 시간 바꾸기', () => {
  it('받은 시각을 다시 눈금에 맞추지 않아 머무는 시간이 그대로다', async () => {
    mockLoadGuestDraft.mockResolvedValue(null);
    mockDays = [
      { places: [{ id: 'a', startTime: '10:05', endTime: '11:00' }] },
    ];
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <Harness params={{ isDraft: true, startDate: '2026-12-01', endDate: '2026-12-01' }} />,
      );
    });
    act(() => hookResult.handleUpdatePlaceTimes('a', 615, 670));
    expect(mockUpdatePlaceTimes).toHaveBeenCalledWith(0, 'a', '10:15', '11:10');

    // 끌었다가 제자리에 놓았을 때는 알리지 않고, 시간이 바뀌었을 때만 알린다.
    jest.useFakeTimers();
    (Toast.show as jest.Mock).mockClear();
    act(() => hookResult.handleUpdatePlaceTimes('a', 605, 660));
    jest.advanceTimersByTime(1000);
    expect(Toast.show).not.toHaveBeenCalled();
    act(() => hookResult.handleUpdatePlaceTimes('a', 615, 670));
    jest.advanceTimersByTime(1000);
    expect(Toast.show).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
    act(() => tree.unmount());
    mockDays = [];
  });
});
