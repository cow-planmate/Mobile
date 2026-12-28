import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import ItineraryViewScreen from '../ItineraryViewScreen';
import { fetchWeather } from '../../../../api/trips';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockWebSocketConnect = jest.fn();
const mockWebSocketDisconnect = jest.fn();
let mockIsConnected = false;

jest.mock('../../../../contexts/WebSocketContext', () => ({
  useWebSocket: () => ({
    connect: mockWebSocketConnect,
    leaveRoom: mockWebSocketDisconnect,
    isConnected: mockIsConnected,
  }),
}));

jest.mock('../../../../api/trips', () => ({
  fetchWeather: jest.fn(),
}));
const mockFetchWeather = fetchWeather as jest.MockedFunction<
  typeof fetchWeather
>;

const mockNavigate = jest.fn();
const mockAddListener = jest.fn((event, callback) => {
  return () => {};
});
const mockNavigation = {
  reset: jest.fn(),
  navigate: mockNavigate,
  addListener: mockAddListener,
  setOptions: jest.fn(),
  dispatch: jest.fn(),
} as any;

const mockRoute = {
  params: {
    planId: '123',
    days: [],
    tripName: 'Test Trip',
  },
} as any;

jest.mock('@tanstack/react-query', () => {
  const client = { setQueryData: jest.fn(), getQueryState: jest.fn() };
  return { useQueryClient: () => client };
});

jest.mock('../../../../hooks/usePlanOwnership', () => ({
  usePlanOwnership: () => ({ isOwner: true, isLoading: false, isError: false }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../../components/common', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    ShareModal: () => React.createElement(View),
    AirplaneLoading: () => React.createElement(View),
    LoadingSpinner: () => React.createElement(View),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, left: 0, right: 0, bottom: 34 }),
}));

jest.mock('react-native-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }: any) => React.createElement(View, null, children);
});

jest.mock('@fortawesome/react-native-fontawesome', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    FontAwesomeIcon: () => React.createElement(View),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Map: () => React.createElement(View),
    ChevronLeft: () => React.createElement(View),
    ListChecks: () => React.createElement(View),
  };
});

jest.mock('../../../../contexts/AlertContext', () => {
  const value = { showAlert: jest.fn() };
  return { useAlert: () => value };
});

jest.mock('../../components/KakaoMapView', () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => React.createElement(View);
});

describe('ItineraryViewScreen - Loading & Weather Logic', () => {
  // 마운트한 트리를 정리하지 않으면 화면이 잡고 있는 구독·타이머가 남아
  // jest 워커가 종료되지 못한다.
  const mountedRenderers: ReactTestRenderer.ReactTestRenderer[] = [];

  const mount = async (element: React.ReactElement) => {
    let created: ReactTestRenderer.ReactTestRenderer | undefined;
    await ReactTestRenderer.act(async () => {
      created = ReactTestRenderer.create(element);
    });
    mountedRenderers.push(created!);
    return created!;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(async () => {
    await ReactTestRenderer.act(async () => {
      mountedRenderers.splice(0).forEach(instance => instance.unmount());
    });
  });

  it('maintains loading until weather is fully loaded', async () => {
    const mockPlanData = {
      message: 'success',
      planFrame: {
        planId: '0199a1b2-c3d4-7e5f-8901-234567890abc',
        planName: 'Test Trip',
        destinationId: 1,
        destinationName: '제주',
        adultCount: 1,
        childCount: 0,
      },
      placeBlocks: [],
      timetables: [
        {
          timetableId: 1,
          date: '2026-07-24',
        },
      ],
    };

    mockedAxios.get.mockResolvedValueOnce({ data: mockPlanData });

    let weatherResolve: any;
    const weatherPromise = new Promise(resolve => {
      weatherResolve = resolve;
    });

    mockFetchWeather.mockImplementationOnce(() => weatherPromise as any);

    const renderer = await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={mockRoute} />,
    );

    expect(renderer).toBeDefined();

    const viewComponent = renderer.root.findByType(
      require('../ItineraryViewScreen.view')
        .default,
    );
    expect(viewComponent.props.isWeatherLoading).toBe(true);

    await ReactTestRenderer.act(async () => {
      weatherResolve({
        weather: [
          {
            date: '2026-07-24',
            tempMin: 20,
            tempMax: 30,
            feelsLike: 25,
            description: 'Sunny',
          },
        ],
      });
    });

    expect(viewComponent.props.isWeatherLoading).toBe(false);
  });

  it('requests weather with route params before the plan response arrives', async () => {
    mockedAxios.get.mockReturnValueOnce(new Promise(() => {}) as any);
    mockFetchWeather.mockResolvedValue({ weather: [], recommendation: '' });
    const route = {
      params: {
        planId: '123',
        travelId: 7,
        startDate: new Date(2026, 7, 1).toISOString(),
        endDate: new Date(2026, 7, 3).toISOString(),
      },
    } as any;

    await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={route} />,
    );

    expect(mockFetchWeather).toHaveBeenCalledWith(
      7,
      '2026-08-01',
      '2026-08-03',
      expect.anything(),
    );
  });

  it('passes itinerary dates when navigating back to the editor', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        message: 'success',
        planFrame: {},
        placeBlocks: [],
        timetables: [],
      },
    });
    const route = {
      params: {
        planId: '123',
        days: [
          { date: new Date(2026, 7, 1), dayNumber: 1, places: [] },
          { date: new Date(2026, 7, 3), dayNumber: 2, places: [] },
        ],
      },
    } as any;

    const renderer = await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={route} />,
    );

    const viewComponent = renderer.root.findByType(
      require('../ItineraryViewScreen.view')
        .default,
    );
    viewComponent.props.handleEdit();

    expect(mockNavigate).toHaveBeenCalledWith(
      'ItineraryEditor',
      expect.objectContaining({
        startDate: '2026-07-31T15:00:00.000Z',
        endDate: '2026-08-02T15:00:00.000Z',
      }),
    );

    // 비어 있는 날에서 장소를 넣으러 가면 그 날짜로 연다.
    await ReactTestRenderer.act(async () =>
      viewComponent.props.setSelectedDayIndex(1),
    );
    renderer.root
      .findByType(require('../ItineraryViewScreen.view').default)
      .props.onAddToEmptyDay();
    expect(mockNavigate).toHaveBeenLastCalledWith(
      'ItineraryEditor',
      expect.objectContaining({ initialDayIndex: 1 }),
    );
  });

  it('does not render the removed "내 일정으로" action button', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        message: 'success',
        planFrame: {},
        placeBlocks: [],
        timetables: [],
      },
    });
    const tree = await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={mockRoute} />,
    );
    const { TouchableOpacity } = require('react-native');
    const action = tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '내 일정으로');
    expect(action).toBeUndefined();
  });

  it('끊긴 채 열어 일정과 날씨를 못 받았으면 다시 연결됐을 때 받는다', async () => {
    jest.useFakeTimers();
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    try {
      mockedAxios.get.mockRejectedValueOnce(new Error('Network Error'));
      mockFetchWeather.mockResolvedValue({ weather: [], recommendation: '' });
      const route = {
        params: {
          planId: '123',
          days: [{ date: new Date(2026, 7, 1), dayNumber: 1, places: [] }],
        },
      } as any;
      const instance = await mount(
        <ItineraryViewScreen navigation={mockNavigation} route={route} />,
      );
      expect(mockFetchWeather).not.toHaveBeenCalled();

      mockedAxios.get.mockResolvedValueOnce({
        data: {
          planFrame: { planName: '제주', destinationId: 7 },
          placeBlocks: [],
          timetables: [{ timetableId: 1, date: '2026-08-01' }],
        },
      });
      mockIsConnected = true;
      await ReactTestRenderer.act(async () => {
        instance.update(
          <ItineraryViewScreen navigation={mockNavigation} route={route} />,
        );
      });
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(mockedAxios.get).toHaveBeenCalledTimes(2);
      expect(mockFetchWeather).toHaveBeenCalledWith(
        7,
        '2026-08-01',
        '2026-08-01',
        expect.anything(),
      );
    } finally {
      mockIsConnected = false;
      consoleError.mockRestore();
      jest.useRealTimers();
    }
  });

  it('다시 시도를 누르면 누름 정보를 요청 취소 신호로 넘기지 않는다', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();
    mockedAxios.get.mockRejectedValue(new Error('Network Error'));
    const instance = await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={mockRoute} />,
    );
    await ReactTestRenderer.act(async () => {
      instance.root
        .findByType(require('../ItineraryViewScreen.view').default)
        .props.onRetryLoad({ nativeEvent: {} });
    });
    expect(mockedAxios.get).toHaveBeenLastCalledWith(expect.anything(), {
      signal: undefined,
    });
    mockedAxios.get.mockReset();
    consoleError.mockRestore();
  });

  it('편집하고 돌아오면 지운 장소까지 반영해 다시 받는다', async () => {
    const listeners: Record<string, Array<() => void>> = {};
    mockAddListener.mockImplementation((event: string, callback: () => void) => {
      (listeners[event] ??= []).push(callback);
      return () => {};
    });
    const emit = (event: string) =>
      ReactTestRenderer.act(async () => listeners[event].forEach(run => run()));
    const plan = (names: string[]) => ({
      data: {
        planFrame: { planName: '새 이름' },
        timetables: [{ timetableId: 1, date: '2026-08-01' }],
        placeBlocks: names.map((name, i) => ({
          blockId: i + 1,
          timetableId: 1,
          placeName: name,
          startTime: '10:00:00',
          endTime: '11:00:00',
        })),
      },
    });
    mockedAxios.get.mockResolvedValueOnce(plan(['A', 'B']));
    const instance = await mount(
      <ItineraryViewScreen navigation={mockNavigation} route={mockRoute} />,
    );
    const names = () =>
      instance.root
        .findByType(require('../ItineraryViewScreen.view').default)
        .props.days[0].places.map((p: { name: string }) => p.name);
    expect(names()).toEqual(['A', 'B']);

    await emit('focus');
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);

    mockedAxios.get.mockResolvedValueOnce(plan(['A']));
    await emit('blur');
    await emit('focus');
    expect(names()).toEqual(['A']);
  });
});
