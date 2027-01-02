import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  View,
  Text,
  Button,
  Dimensions,
  Keyboard,
  StyleSheet,
} from 'react-native';
import axios from 'axios';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('../../../../utils/toast', () => ({
  ...jest.requireActual('../../../../utils/toast'),
  showToastAfterClose: jest.fn(),
}));
jest.mock('../../components/PlaceDetailSheet', () => () => null);
jest.mock('@react-navigation/material-top-tabs', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    createMaterialTopTabNavigator: () => {
      return {
        Navigator: ({ children }: any) => (
          <View testID="mock-top-tab-navigator">{children}</View>
        ),
        Screen: ({ name, children, component }: any) => {
          const renderedContent =
            typeof children === 'function'
              ? children()
              : component
              ? React.createElement(component)
              : null;
          return (
            <View testID={`mock-tab-screen-${name}`}>{renderedContent}</View>
          );
        },
      };
    },
  };
});

// 화면을 어떻게 쌓는지는 openViewAfterEdit 테스트에서 본다. 여기서는 보기로 가는지만 본다.
jest.mock('../../utils/openViewAfterEdit', () => ({
  openViewAfterEdit: (navigation: any, _key: string, params: unknown) =>
    navigation.navigate('ItineraryView', params),
}));

jest.mock('@react-navigation/native', () => ({
  TabActions: {
    jumpTo: jest.fn(),
  },
  useIsFocused: () => true,
  useNavigation: () => ({
    goBack: jest.fn(),
    navigate: jest.fn(),
  }),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const View = ({ children, style }: any) =>
    React.createElement('View', { style }, children);
  return {
    __esModule: true,
    default: {
      View,
    },
    useSharedValue: (val: any) => ({ value: val }),
    useAnimatedStyle: (fn: any) => fn(),
    withSpring: (val: any) => val,
    withTiming: (val: any) => val,
    withSequence: (...vals: any[]) => vals[0],
    Easing: {
      in: () => () => 0,
      out: () => () => 0,
      inOut: () => () => 0,
      cubic: () => 0,
      linear: () => 0,
    },
    runOnJS: (fn: any) => fn,
    useReducedMotion: () => false,
  };
});

// 불러오는 동안의 회색 자리 표시도 색 보간을 쓴다. 모양은 전용 테스트가 본다.
jest.mock('../../components/ItineraryEditorSkeleton', () => () => null);
jest.mock('../../../../components/ui/Skeleton', () => ({
  ...jest.requireActual('../../../../components/ui/Skeleton'),
  Bone: () => null,
}));

// 이 테스트의 애니메이션 목은 최소한이라 회전 호가 쓰는 항목이 없다. 그림은 필요 없으니 비운다.
jest.mock('../../../../components/common/LoadingSpinner', () => ({
  __esModule: true,
  default: () => null,
  Spinner: () => null,
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

jest.mock('@fortawesome/react-native-fontawesome', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    FontAwesomeIcon: () =>
      React.createElement(View, { testID: 'mock-fa-icon' }),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Map: () => React.createElement(View, { testID: 'mock-lucide-map-icon' }),
    ChevronLeft: () =>
      React.createElement(View, { testID: 'mock-lucide-chevron-left' }),
    ListChecks: () =>
      React.createElement(View, { testID: 'mock-lucide-list-checks' }),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, left: 0, right: 0, bottom: 34 }),
}));

jest.mock('../../components/TimelineItem', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    __esModule: true,
    CATEGORY_NAMES: { 4: '검색' },
    resolveCategoryId: () => 4,
    default: ({ item }: any) =>
      React.createElement(
        Text,
        { testID: `timeline-item-${item.id}` },
        item.name,
      ),
  };
});

jest.mock('../../components/KakaoMapView', () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => React.createElement(View, { testID: 'mock-kakao-map' });
});

jest.mock('../../../../components/common', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    AirplaneLoading: () =>
      React.createElement(View, { testID: 'mock-airplane-loading' }),
    ScheduleEditModal: () =>
      React.createElement(View, { testID: 'mock-schedule-edit-modal' }),
    PlanInfoModal: () =>
      React.createElement(View, { testID: 'mock-plan-info-modal' }),
    ShareModal: () => React.createElement(View, { testID: 'mock-share-modal' }),
  };
});

jest.mock(
  '../../components/PlaceRecommendationList',
  () => {
    const React = require('react');
    const { View } = require('react-native');
    const Mock = () =>
      React.createElement(View, { testID: 'mock-place-recommendation-list' });
    Mock.__esModule = true;
    Mock.default = Mock;
    Mock.PLACE_TABS = ['관광지', '숙소', '식당', '직접 추가', '검색'];
    Mock.PLACE_PICK_UP_MS = 350;
    return Mock;
  },
);

jest.mock('../../components/weather/WeatherHeader', () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => React.createElement(View, { testID: 'mock-weather-header' });
});

jest.mock('axios', () => ({
  get: jest.fn(() => Promise.resolve({ data: {} })),
  post: jest.fn(() => Promise.resolve({ data: {} })),
  patch: jest.fn(() => Promise.resolve({ data: {} })),
  delete: jest.fn(() => Promise.resolve({ data: {} })),
}));

jest.mock('react-native-fast-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  const FastImage = (props: any) => React.createElement(View, props);
  (FastImage as any).priority = {
    low: 'low',
    normal: 'normal',
    high: 'high',
  };
  (FastImage as any).resizeMode = {
    contain: 'contain',
    cover: 'cover',
    stretch: 'stretch',
    center: 'center',
  };
  return FastImage;
});

jest.mock(
  '@env',
  () => ({
    API_URL: 'mock-api-url',
  }),
  { virtual: true },
);

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-date-picker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return (props: any) => React.createElement(View, props);
});

import ItineraryEditorScreenView from '../ItineraryEditorScreen.view';
import ChatbotWindow from '../../components/chatbot/ChatbotWindow';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import ItineraryEditorScreenComponent from '../ItineraryEditorScreen';
import { styles, TAB_FILL } from '../ItineraryEditorScreen.styles';

// 화면 뷰는 여러 파일로 나뉘어 있어서, 소스 검사는 뷰와 editor 폴더 전체를 합쳐서 본다.
const readEditorViewSource = () =>
  [
    join(__dirname, '../ItineraryEditorScreen.view.tsx'),
    ...readdirSync(join(__dirname, '../../components/editor'))
      .filter(name => /\.tsx?$/.test(name))
      .map(name => join(__dirname, '../../components/editor', name)),
  ]
    .map(file => readFileSync(file, 'utf8'))
    .join('\n');

function ItineraryEditorScreen(
  props: React.ComponentProps<typeof ItineraryEditorScreenComponent>,
) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ItineraryEditorScreenComponent {...props} />
    </QueryClientProvider>
  );
}
import EditAccessGate from '../../components/EditAccessGate';
import PlaceEditModal from '../../components/PlaceEditModal';
import { createTempPlaceId } from '../../utils/planSyncPayload';
import { showToastAfterClose } from '../../../../utils/toast';
import PlaceDetailSheet from '../../components/PlaceDetailSheet';
import { Day } from '../../contexts/ItineraryContext';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: mockShowAlert,
  }),
}));

const mockPlanOwnership = {
  isOwner: true,
  isEditor: false,
  canEdit: true,
  isResolved: true,
  isLoading: false,
  isError: false,
};
jest.mock('../../../../hooks/usePlanOwnership', () => ({
  usePlanOwnership: () => mockPlanOwnership,
}));

const mockWebSocket = {
  connect: jest.fn(),
  leaveRoom: jest.fn(),
  onlineUsers: [],
  sendMessage: jest.fn(),
  isConnected: false,
  subscribeToMessages: jest.fn(),
  unsubscribeFromMessages: jest.fn(),
  noteServerEdit: jest.fn(),
};
jest.mock('../../../../contexts/WebSocketContext', () => ({
  useWebSocket: () => mockWebSocket,
}));

const mockItinerary = {
  updatePlaceMemo: jest.fn(),
  updatePlaceDetails: jest.fn(),
  addPlaceToDay: jest.fn(),
  settleOfflineOverlaps: jest.fn(),
  captureLocalEdits: () => ({ days: [], unsent: [], messages: [] }),
  restoreLocalEdits: () => false,
  setDays: jest.fn(),
};
jest.mock('../../contexts/ItineraryContext', () => ({
  useItinerary: () => mockItinerary,
}));

const mockPlaces = {
  fetchAllRecommendations: jest.fn(),
  resetPlaces: jest.fn(),
};
jest.mock('../../contexts/PlacesContext', () => ({
  usePlaces: () => mockPlaces,
}));

const mockItineraryEditor = {
  days: [] as Day[],
  selectedDayIndex: 0,
  setSelectedDayIndex: jest.fn(),
  tripName: '제주도 여행',
  setTripName: jest.fn(),
  isEditingTripName: false,
  setIsEditingTripName: jest.fn(),
  timelineScrollRef: { current: null } as any,
  formatDate: (d: Date) => d.toISOString().split('T')[0],
  handleUpdatePlaceTimes: jest.fn(),
  handleDeletePlace: jest.fn(),
  handleAddPlace: jest.fn(),
  selectedDay: null as any,
  planMetadata: {},
  fetchPlanDetails: jest.fn(),
};
jest.mock('../../hooks/useItineraryEditor', () => ({
  useItineraryEditor: () => mockItineraryEditor,
}));

const mockDays: Day[] = [
  {
    dayNumber: 1,
    date: new Date('2024-08-01T00:00:00.000Z'),
    startTime: '09:00:00',
    endTime: '22:00:00',
    places: [
      {
        id: '1',
        name: '제주국제공항',
        address: '제주특별자치도 제주시 공항로 2',
        startTime: '09:30:00',
        endTime: '10:30:00',
        latitude: 33.5113,
        longitude: 126.493,
        category: '교통',
        type: '기타' as const,
        imageUrl: '',
      },
    ],
  },
  {
    dayNumber: 2,
    date: new Date('2024-08-02T00:00:00.000Z'),
    startTime: '09:00:00',
    endTime: '21:00:00',
    places: [
      {
        id: '2',
        name: '애월 카페거리',
        address: '제주특별자치도 제주시 애월읍 애월리',
        startTime: '11:30:00',
        endTime: '13:00:00',
        latitude: 33.4623,
        longitude: 126.3106,
        category: '음식점',
        type: '식당' as const,
        imageUrl: '',
      },
    ],
  },
];

describe('ItineraryEditorScreenView Component', () => {
  it('correctly propagates Context values when the selected day index changes', async () => {
    const TestWrapper = () => {
      const [selectedDayIndex, setSelectedDayIndex] = React.useState(0);

      return (
        <View>
          <Button
            title="Switch to Day 2"
            testID="btn-day-2"
            onPress={() => setSelectedDayIndex(1)}
          />
          <Button
            title="Switch to Day 1"
            testID="btn-day-1"
            onPress={() => setSelectedDayIndex(0)}
          />
          <ItineraryEditorScreenView
            days={mockDays}
            selectedDayIndex={selectedDayIndex}
            setSelectedDayIndex={setSelectedDayIndex}
            tripName="제주도 여행"
            isEditingTripName={false}
            setIsEditingTripName={() => {}}
            setTripName={() => {}}
            onSaveTripName={() => {}}
            timelineScrollRef={{ current: null } as any}
            formatDate={d => d.toISOString().split('T')[0]}
            handleUpdatePlaceTimes={() => {}}
            handleDeletePlace={() => {}}
            handleAddPlace={() => {}}
            selectedDay={mockDays[selectedDayIndex]}
            isScheduleEditVisible={false}
            setScheduleEditVisible={() => {}}
            onConfirmScheduleEdit={() => {}}
            destination="제주도"
            onComplete={() => {}}
            onOpenParticipants={() => {}}
            onOpenMap={() => {}}
            onOpenShare={() => {}}
            onOpenChecklist={() => {}}
            onOpenChatbot={() => {}}
            onUndo={() => {}}
            onRedo={() => {}}
            participantsCount={0}
            planId={null}
            onOpenDetail={() => {}}
            weatherMap={{}}
            onOpenPlanInfo={() => {}}
            onGoBack={() => {}}
            pendingPlace={null}
            previewStartTime={null}
            previewEndTime={null}
            setPreviewStartTime={() => {}}
            setPreviewEndTime={() => {}}
            onCancelPlacement={() => {}}
          />
        </View>
      );
    };

    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(<TestWrapper />);
    });

    expect(rendererInstance).toBeDefined();

    const timelineScreenDay1 = rendererInstance!.root.findByProps({
      testID: 'editor-timeline',
    });
    expect(
      timelineScreenDay1.findByProps({ testID: 'timeline-item-1' }),
    ).toBeTruthy();
    expect(() =>
      timelineScreenDay1.findByProps({ testID: 'timeline-item-2' }),
    ).toThrow();

    const btnDay2 = rendererInstance!.root.findByProps({ testID: 'btn-day-2' });
    await act(async () => {
      btnDay2.props.onPress();
    });

    const timelineScreenDay2 = rendererInstance!.root.findByProps({
      testID: 'editor-timeline',
    });
    expect(
      timelineScreenDay2.findByProps({ testID: 'timeline-item-2' }),
    ).toBeTruthy();
    expect(() =>
      timelineScreenDay2.findByProps({ testID: 'timeline-item-1' }),
    ).toThrow();

    const btnDay1 = rendererInstance!.root.findByProps({ testID: 'btn-day-1' });
    await act(async () => {
      btnDay1.props.onPress();
    });

    const timelineScreenDay1Again = rendererInstance!.root.findByProps({
      testID: 'editor-timeline',
    });
    expect(
      timelineScreenDay1Again.findByProps({ testID: 'timeline-item-1' }),
    ).toBeTruthy();
    expect(() =>
      timelineScreenDay1Again.findByProps({ testID: 'timeline-item-2' }),
    ).toThrow();
  });

  it('장소가 있는 날은 시트를 접어 열고, 빈 날은 목록을 펴서 연다', async () => {
    const sheetDays: Day[] = [mockDays[0], { ...mockDays[1], places: [] }];
    const screen = (
      dayIndex: number,
      pendingPlace: any = null,
      isPlanLoading = false,
    ) => (
      <ItineraryEditorScreenView
        isPlanLoading={isPlanLoading}
        days={sheetDays}
        selectedDayIndex={dayIndex}
        setSelectedDayIndex={() => {}}
        tripName="제주도 여행"
        isEditingTripName={false}
        setIsEditingTripName={() => {}}
        setTripName={() => {}}
        onSaveTripName={() => {}}
        timelineScrollRef={{ current: null } as any}
        formatDate={d => d.toISOString().split('T')[0]}
        handleUpdatePlaceTimes={() => {}}
        handleDeletePlace={() => {}}
        handleAddPlace={() => {}}
        selectedDay={sheetDays[dayIndex]}
        isScheduleEditVisible={false}
        setScheduleEditVisible={() => {}}
        onConfirmScheduleEdit={() => {}}
        destination="제주도"
        onComplete={() => {}}
        onOpenParticipants={() => {}}
        onOpenMap={() => {}}
        onOpenShare={() => {}}
        onOpenChecklist={() => {}}
        onOpenChatbot={() => {}}
        onUndo={() => {}}
        onRedo={() => {}}
        participantsCount={0}
        planId={null}
        onOpenDetail={() => {}}
        weatherMap={{}}
        onOpenPlanInfo={() => {}}
        onGoBack={() => {}}
        pendingPlace={pendingPlace}
        previewStartTime={null}
        previewEndTime={null}
        setPreviewStartTime={() => {}}
        setPreviewEndTime={() => {}}
        onCancelPlacement={() => {}}
      />
    );
    const open = async (dayIndex: number, isPlanLoading = false) => {
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderer.create(screen(dayIndex, null, isPlanLoading));
      });
      // 본문 크기를 재야 시트가 자리를 잡는다.
      await act(async () => {
        tree.root
          .findAll(
            node =>
              typeof node.type === 'string' &&
              !!node.props.onLayout &&
              StyleSheet.flatten(node.props.style) &&
              JSON.stringify(StyleSheet.flatten(node.props.style)) ===
                JSON.stringify(StyleSheet.flatten(styles.editorBody)),
          )
          .forEach(node =>
            node.props.onLayout({
              nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } },
            }),
          );
      });
      return tree;
    };
    const buttons = (tree: renderer.ReactTestRenderer) =>
      tree.root.findAllByProps({ testID: 'btn-open-places' });

    const filled = await open(0);
    expect(buttons(filled).length).toBeGreaterThan(0);
    // 놓을 자리를 고르는 동안에는 숨기고, 빈 날로 가면 목록을 편다.
    await act(async () => filled.update(screen(0, { id: 'p', name: '새 장소' })));
    expect(buttons(filled)).toHaveLength(0);
    await act(async () => filled.update(screen(1)));
    expect(buttons(filled)).toHaveLength(0);
    await act(async () => filled.unmount());

    const pressed = await open(0);
    await act(async () => buttons(pressed)[0].props.onPress());
    expect(buttons(pressed)).toHaveLength(0);
    await act(async () => pressed.unmount());

    const empty = await open(1);
    expect(buttons(empty)).toHaveLength(0);
    await act(async () => empty.unmount());

    // 장소를 받기 전에는 접어 두고, 다 받은 뒤 빈 날이면 편다.
    const loading = await open(1, true);
    expect(buttons(loading).length).toBeGreaterThan(0);
    await act(async () => loading.update(screen(1)));
    expect(buttons(loading)).toHaveLength(0);
    await act(async () => loading.unmount());

    // 받는 중 표시가 먼저 꺼져도 날짜가 아직 없으면 펴지 않는다.
    const late = await open(9);
    await act(async () => late.update(screen(0)));
    expect(buttons(late).length).toBeGreaterThan(0);
    await act(async () => late.unmount());
  });

  it('renders undo and redo buttons in the title row', async () => {
    const mockUndo = jest.fn();
    const mockRedo = jest.fn();

    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(
        <ItineraryEditorScreenView
          days={mockDays}
          selectedDayIndex={0}
          setSelectedDayIndex={() => {}}
          tripName="제주도 여행"
          isEditingTripName={false}
          setIsEditingTripName={() => {}}
          setTripName={() => {}}
          onSaveTripName={() => {}}
          timelineScrollRef={{ current: null } as any}
          formatDate={d => d.toISOString().split('T')[0]}
          handleUpdatePlaceTimes={() => {}}
          handleDeletePlace={() => {}}
          handleAddPlace={() => {}}
          selectedDay={mockDays[0]}
          isScheduleEditVisible={false}
          setScheduleEditVisible={() => {}}
          onConfirmScheduleEdit={() => {}}
          destination="제주도"
          onComplete={() => {}}
          onOpenParticipants={() => {}}
          onOpenMap={() => {}}
          onOpenShare={() => {}}
          onOpenChecklist={() => {}}
          onOpenChatbot={() => {}}
          onUndo={mockUndo}
          onRedo={mockRedo}
          participantsCount={0}
          planId={null}
          onOpenDetail={() => {}}
          weatherMap={{}}
          onOpenPlanInfo={() => {}}
          onGoBack={() => {}}
          pendingPlace={null}
          previewStartTime={null}
          previewEndTime={null}
          setPreviewStartTime={() => {}}
          setPreviewEndTime={() => {}}
          onCancelPlacement={() => {}}
        />,
      );
    });

    expect(rendererInstance).toBeDefined();

    const undoButton = rendererInstance!.root.findByProps({
      testID: 'btn-undo',
    });
    expect(undoButton).toBeDefined();

    await act(async () => {
      undoButton?.props.onPress();
    });

    expect(mockUndo).toHaveBeenCalledTimes(1);

    const redoButton = rendererInstance!.root.findByProps({
      testID: 'btn-redo',
    });
    expect(redoButton).toBeDefined();

    await act(async () => {
      redoButton?.props.onPress();
    });

    expect(mockRedo).toHaveBeenCalledTimes(1);
  });
});

describe('날짜 탭 스크롤', () => {
  const manyDays: Day[] = Array.from({ length: 12 }, (_, i) => ({
    ...mockDays[0],
    dayNumber: i + 1,
    date: new Date(Date.UTC(2024, 7, 1 + i)),
  }));

  it('작은 화면에서 AI 창에 글을 쓰는 동안만 도구 줄과 일차 탭을 접는다', async () => {
    const original = Dimensions.get('window');
    const listeners: Record<string, Array<(event: any) => void>> = {};
    const spy = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation((name, listener) => {
        (listeners[name] ??= []).push(listener as (event: any) => void);
        return { remove: () => {} } as any;
      });
    const emit = (name: string) =>
      act(async () => {
        listeners[name]?.forEach(listener =>
          listener({ endCoordinates: { screenY: 500, height: 300 } }),
        );
      });
    const isFolded = (tree: renderer.ReactTestRenderer) => {
      let node: renderer.ReactTestInstance | null = tree.root.findAllByProps({
        accessibilityLabel: '일정 기간 편집',
      })[0];
      while (node) {
        if (StyleSheet.flatten(node.props.style)?.display === 'none') return true;
        node = node.parent;
      }
      return false;
    };
    const open = async (height: number) => {
      Object.keys(listeners).forEach(name => delete listeners[name]);
      Dimensions.set({ window: { ...original, height } });
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderer.create(
          <ItineraryEditorScreenView
            isChatbotOpen
            days={manyDays}
            selectedDayIndex={0}
            setSelectedDayIndex={() => {}}
            tripName="제주도 여행"
            isEditingTripName={false}
            setIsEditingTripName={() => {}}
            setTripName={() => {}}
            onSaveTripName={() => {}}
            timelineScrollRef={{ current: null } as any}
            formatDate={d => d.toISOString().split('T')[0]}
            handleUpdatePlaceTimes={() => {}}
            handleDeletePlace={() => {}}
            handleAddPlace={() => {}}
            selectedDay={manyDays[0]}
            isScheduleEditVisible={false}
            setScheduleEditVisible={() => {}}
            onConfirmScheduleEdit={() => {}}
            destination="제주도"
            onComplete={() => {}}
            onOpenParticipants={() => {}}
            onOpenMap={() => {}}
            onOpenShare={() => {}}
            onOpenChecklist={() => {}}
            onOpenChatbot={() => {}}
            onUndo={() => {}}
            onRedo={() => {}}
            participantsCount={0}
            planId={null}
            onOpenDetail={() => {}}
            weatherMap={{}}
            onOpenPlanInfo={() => {}}
            onGoBack={() => {}}
            pendingPlace={null}
            previewStartTime={null}
            previewEndTime={null}
            setPreviewStartTime={() => {}}
            setPreviewEndTime={() => {}}
            onCancelPlacement={() => {}}
          />
        );
      });
      return tree;
    };

    const small = await open(800);
    expect(isFolded(small)).toBe(false);
    await emit('keyboardDidShow');
    expect(isFolded(small)).toBe(true);
    await emit('keyboardDidHide');
    expect(isFolded(small)).toBe(false);
    await act(async () => small.unmount());

    const usual = await open(1334);
    await emit('keyboardDidShow');
    expect(isFolded(usual)).toBe(false);
    await act(async () => usual.unmount());

    spy.mockRestore();
    Dimensions.set({ window: original });
  });

  it('AI 창이 열리면 화면 전체를 막으로 덮고 닫아도 창은 붙여 둔다', async () => {
    const screen = (isChatbotOpen: boolean) => (
      <ItineraryEditorScreenView
        isChatbotOpen={isChatbotOpen}
        days={manyDays}
        selectedDayIndex={0}
        setSelectedDayIndex={() => {}}
        tripName="제주도 여행"
        isEditingTripName={false}
        setIsEditingTripName={() => {}}
        setTripName={() => {}}
        onSaveTripName={() => {}}
        timelineScrollRef={{ current: null } as any}
        formatDate={d => d.toISOString().split('T')[0]}
        handleUpdatePlaceTimes={() => {}}
        handleDeletePlace={() => {}}
        handleAddPlace={() => {}}
        selectedDay={manyDays[0]}
        isScheduleEditVisible={false}
        setScheduleEditVisible={() => {}}
        onConfirmScheduleEdit={() => {}}
        destination="제주도"
        onComplete={() => {}}
        onOpenParticipants={() => {}}
        onOpenMap={() => {}}
        onOpenShare={() => {}}
        onOpenChecklist={() => {}}
        onOpenChatbot={() => {}}
        onUndo={() => {}}
        onRedo={() => {}}
        participantsCount={0}
        planId={null}
        onOpenDetail={() => {}}
        weatherMap={{}}
        onOpenPlanInfo={() => {}}
        onGoBack={() => {}}
        pendingPlace={null}
        previewStartTime={null}
        previewEndTime={null}
        setPreviewStartTime={() => {}}
        setPreviewEndTime={() => {}}
        onCancelPlacement={() => {}}
      />
    );
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(screen(false));
    });
    const scrims = () =>
      tree.root.findAll(
        node =>
          node.props.testID === 'chatbot-scrim' &&
          typeof node.type === 'string',
      );
    const chatbot = tree.root.findByType(ChatbotWindow);
    const hiddenFromReader = () =>
      tree.root.findAll(
        node =>
          node.props.importantForAccessibility === 'no-hide-descendants' &&
          typeof node.type === 'string',
      ).length;
    expect(scrims()).toHaveLength(0);
    expect(hiddenFromReader()).toBe(0);

    await act(async () => {
      tree.update(screen(true));
    });
    expect(scrims()).toHaveLength(1);
    // 본문 안이 아니라 화면 맨 바깥에 깔려야 위쪽 도구까지 덮인다.
    const outermost = tree.toJSON() as renderer.ReactTestRendererJSON;
    expect(
      outermost.children?.some(
        child =>
          typeof child !== 'string' && child.props.testID === 'chatbot-scrim',
      ),
    ).toBe(true);
    // 위쪽 도구, 일차 줄, 시간표와 시트는 화면 읽기에서도 가려진다.
    expect(hiddenFromReader()).toBe(3);

    await act(async () => {
      tree.update(screen(false));
    });
    expect(scrims()).toHaveLength(0);
    expect(hiddenFromReader()).toBe(0);
    expect(tree.root.findByType(ChatbotWindow)).toBe(chatbot);
    await act(async () => tree.unmount());
  });

  it('탭을 미는 동안 편집 화면을 다시 그리지 않고 흐림이 바뀔 때만 그린다', async () => {
    let commits = 0;
    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(
        <React.Profiler id="editor" onRender={() => (commits += 1)}>
          <ItineraryEditorScreenView
            days={manyDays}
            selectedDayIndex={0}
            setSelectedDayIndex={() => {}}
            tripName="제주도 여행"
            isEditingTripName={false}
            setIsEditingTripName={() => {}}
            setTripName={() => {}}
            onSaveTripName={() => {}}
            timelineScrollRef={{ current: null } as any}
            formatDate={d => d.toISOString().split('T')[0]}
            handleUpdatePlaceTimes={() => {}}
            handleDeletePlace={() => {}}
            handleAddPlace={() => {}}
            selectedDay={manyDays[0]}
            isScheduleEditVisible={false}
            setScheduleEditVisible={() => {}}
            onConfirmScheduleEdit={() => {}}
            destination="제주도"
            onComplete={() => {}}
            onOpenParticipants={() => {}}
            onOpenMap={() => {}}
            onOpenShare={() => {}}
            onOpenChecklist={() => {}}
            onOpenChatbot={() => {}}
            onUndo={() => {}}
            onRedo={() => {}}
            participantsCount={0}
            planId={null}
            onOpenDetail={() => {}}
            weatherMap={{}}
            onOpenPlanInfo={() => {}}
            onGoBack={() => {}}
            pendingPlace={null}
            previewStartTime={null}
            previewEndTime={null}
            setPreviewStartTime={() => {}}
            setPreviewEndTime={() => {}}
            onCancelPlacement={() => {}}
          />
        </React.Profiler>,
      );
    });

    const tabs = rendererInstance!.root.find(
      node => node.props.horizontal === true && !!node.props.onScroll,
    );
    // 탭 줄이 화면보다 넓어서 밀 수 있는 상태로 만든다.
    await act(async () => {
      tabs.props.onLayout({ nativeEvent: { layout: { width: 300 } } });
      tabs.props.onContentSizeChange(1200, 48);
    });

    const scrollTo = async (x: number) => {
      await act(async () => {
        tabs.props.onScroll({ nativeEvent: { contentOffset: { x } } });
      });
    };

    // 흐름이 자리 잡을 때까지 두 번 민다.
    await scrollTo(100);
    await scrollTo(150);
    const settled = commits;

    // 흐림이 그대로인 범위에서 계속 밀어도 다시 그리지 않는다.
    await scrollTo(200);
    await scrollTo(250);
    await scrollTo(300);
    expect(commits).toBe(settled);

    // 끝에 닿아 오른쪽 흐림이 사라질 때만 다시 그린다.
    await scrollTo(900);
    expect(commits).toBe(settled + 1);
  });
});

describe('ItineraryEditorScreen Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockWebSocket.isConnected = false;
    mockItineraryEditor.planMetadata = {};
    mockPlanOwnership.isOwner = true;
    mockPlanOwnership.isEditor = false;
    mockPlanOwnership.canEdit = true;
    mockPlanOwnership.isResolved = true;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('장소 이동 미리보기 중에는 저장하지 않고 놓을 때 한 번만 추가한다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    } as any;
    const route = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;
    const RecommendationList = require('../../components/PlaceRecommendationList');
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    tree!.root
      .findAll(node => jest.isMockFunction(node.instance?.measureInWindow))
      .forEach(node => {
        node.instance.measureInWindow.mockImplementation(
          (
            callback: (
              x: number,
              y: number,
              width: number,
              height: number,
            ) => void,
          ) => callback(0, 100, 400, 600),
        );
      });
    const place = {
      ...mockDays[0].places[0],
      id: 'new-place',
      name: '새 장소',
    };
    act(() => {
      tree!.root.findByType(RecommendationList).props.onPickUpPlace(place, 300);
    });
    expect(
      tree!.root.findByType(ItineraryEditorScreenView).props.pendingPlace.name,
    ).toBe('새 장소');
    expect(mockItineraryEditor.handleAddPlace).not.toHaveBeenCalled();
    act(() => {
      tree!.root.findByType(RecommendationList).props.onDragPlace(200);
      tree!.root.findByType(RecommendationList).props.onDropPlace(200);
    });
    expect(mockItineraryEditor.handleAddPlace).toHaveBeenCalledTimes(1);
    expect(mockItineraryEditor.handleAddPlace).toHaveBeenCalledWith(
      expect.objectContaining({ name: '새 장소' }),
    );
    expect(
      tree!.root.findByType(ItineraryEditorScreenView).props.pendingPlace,
    ).toBeNull();
    act(() => tree!.unmount());
  });

  it('짧게 누른 장소는 카드로 기다렸다가 끌어 놓거나 빈 시간을 누르면 바로 담긴다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const RecommendationList = require('../../components/PlaceRecommendationList');
    const PendingPlaceCard =
      require('../../components/editor/PendingPlaceCard').default;
    const TimelineComponent =
      require('../../components/editor/TimelineComponent').default;
    const route = {
      params: { planId: 'plan-1', destination: '제주', travelId: 1 },
    } as any;
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      setParams: jest.fn(),
      goBack: jest.fn(),
      navigate: jest.fn(),
    } as any;
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    tree!.root
      .findAll(node => jest.isMockFunction(node.instance?.measureInWindow))
      .forEach(node =>
        node.instance.measureInWindow.mockImplementation((callback: any) =>
          callback(0, 100, 400, 600),
        ),
      );
    const place = {
      ...mockDays[0].places[0],
      id: 'new-place',
      name: '새 장소',
    };
    const press = () =>
      act(() =>
        tree!.root.findByType(RecommendationList).props.onPressPlace(place),
      );
    const pending = () =>
      tree!.root.findByType(ItineraryEditorScreenView).props.pendingPlace;

    press();
    // 있던 장소는 눌러도 열리지 않게 가라앉는다.
    expect(tree!.root.findByType(TimelineComponent).props.isPlacing).toBe(true);

    // 시간표 밖에 놓으면 장소를 버리지 않고 카드로 되돌린다.
    act(() => tree!.root.findByType(PendingPlaceCard).props.onPickUp(place, 300, 100));
    act(() => tree!.root.findByType(PendingPlaceCard).props.onDrop(0, 100));
    expect(pending().name).toBe('새 장소');
    expect(mockItineraryEditor.handleAddPlace).not.toHaveBeenCalled();

    act(() => tree!.root.findByType(PendingPlaceCard).props.onPickUp(place, 300, 100));
    act(() => {
      tree!.root.findByType(PendingPlaceCard).props.onDrag(200, 100);
      tree!.root.findByType(PendingPlaceCard).props.onDrop(200, 100);
    });
    expect(mockItineraryEditor.handleAddPlace).toHaveBeenCalledTimes(1);
    expect(pending()).toBeNull();

    press();
    act(() =>
      tree!.root
        .findByType(TimelineComponent)
        .props.onPlaceAt('12:00:00', '13:00:00'),
    );
    expect(mockItineraryEditor.handleAddPlace).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: '새 장소', startTime: '12:00:00' }),
    );
    expect(pending()).toBeNull();

    // 목록에서 꾹 눌러 끄는 동안에도 있던 장소는 회색이고, 놓으면 돌아온다.
    const TimelineItem = require('../../components/TimelineItem').default;
    const muted = () =>
      tree!.root.findAllByType(TimelineItem).map(node => node.props.isMuted);
    expect(muted()).not.toContain(true);
    act(() =>
      tree!.root
        .findByType(RecommendationList)
        .props.onPickUpPlace(place, 300, 100),
    );
    expect(muted().length).toBeGreaterThan(0);
    expect(muted()).not.toContain(false);
    act(() => tree!.root.findByType(RecommendationList).props.onCancelPickUp());
    expect(muted()).not.toContain(true);
    act(() => tree!.unmount());
  });

  it('장소 편집 창에서 바꾼 필드만 저장하여 다른 사람의 시간 변경을 보존한다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    } as any;
    const route = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    const place = mockDays[0].places[0];
    await act(async () => {
      tree!.root
        .findByType(ItineraryEditorScreenView)
        .props.onOpenDetail(place);
    });
    mockItineraryEditor.days = [
      { ...mockDays[0], places: [{ ...place, startTime: '11:00:00' }] },
    ];
    await act(async () => {
      tree!.update(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    await act(async () => {
      tree!.root
        .findByType(PlaceEditModal)
        .props.onSave({ ...place, memo: '메모만 변경' });
    });
    expect(mockItinerary.updatePlaceDetails).toHaveBeenCalledWith(0, place.id, {
      memo: '메모만 변경',
    });
    await act(async () => {
      tree!.unmount();
    });
  });

  describe('창을 연 사이 장소가 바뀌었을 때', () => {
    const openThenChange = async (
      place: any,
      places: any[],
      timetableId?: number,
    ) => {
      mockItineraryEditor.days = [{ ...mockDays[0], places: [place] }];
      mockItineraryEditor.selectedDay = mockItineraryEditor.days[0];
      const navigation = {
        addListener: jest.fn(() => jest.fn()),
        goBack: jest.fn(),
        navigate: jest.fn(),
        setParams: jest.fn(),
      } as any;
      const route = { params: { planId: 'plan-123' } } as any;
      const screen = () => (
        <ItineraryEditorScreen route={route} navigation={navigation} />
      );
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderer.create(screen());
      });
      await act(async () =>
        tree.root
          .findByType(ItineraryEditorScreenView)
          .props.onOpenDetail(place),
      );
      mockItineraryEditor.days = [{ ...mockDays[0], places, timetableId }];
      await act(async () => tree.update(screen()));
      mockItinerary.updatePlaceDetails.mockClear();
      mockItineraryEditor.handleDeletePlace.mockClear();
      (showToastAfterClose as jest.Mock).mockClear();
      return tree;
    };
    const place = mockDays[0].places[0];

    const save = async (tree: renderer.ReactTestRenderer, changes: any) => {
      let result!: boolean | void;
      await act(async () => {
        result = tree.root
          .findByType(PlaceEditModal)
          .props.onSave({ ...place, ...changes });
      });
      return result;
    };
    const press = (index: number) =>
      act(async () => mockShowAlert.mock.calls.at(-1)![0].buttons[index].onPress());
    beforeEach(() => {
      mockShowAlert.mockClear();
      mockItinerary.addPlaceToDay.mockClear();
    });

    it('다른 사람이 지운 장소는 다시 넣을지 묻고 고친 내용으로 넣는다', async () => {
      const other = {
        ...place,
        id: '9',
        name: '자매국수',
        startTime: '10:00:00',
        endTime: '11:00:00',
      };
      const tree = await openThenChange(place, [other]);
      expect(await save(tree, { memo: '메모' })).toBe(false);
      expect(mockShowAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '장소를 다시 넣고 저장할까요?',
          note: '다시 넣으면 자매국수 시간도 함께 바뀌어요.',
          backOnlyCloses: true,
        }),
      );
      // 묻는 동안 고치던 창은 그대로 둔다.
      expect(tree.root.findAllByType(PlaceEditModal)).toHaveLength(1);
      expect(mockItinerary.addPlaceToDay).not.toHaveBeenCalled();
      await press(1);
      expect(mockItinerary.addPlaceToDay).toHaveBeenCalledWith(
        0,
        expect.objectContaining({
          name: place.name,
          memo: '메모',
          startTime: '09:30',
          endTime: '10:30',
        }),
      );
      expect(showToastAfterClose).toHaveBeenCalledWith(
        expect.objectContaining({ text1: '장소를 다시 넣었어요' }),
      );
      expect(tree.root.findAllByType(PlaceEditModal)).toHaveLength(0);
      await act(async () => tree.unmount());
    });

    it('겹치는 장소가 없으면 안내 줄이 없고, 넣지 않으면 창만 닫는다', async () => {
      const tree = await openThenChange(place, []);
      await save(tree, { memo: '메모' });
      expect(mockShowAlert.mock.calls.at(-1)![0].note).toBeUndefined();
      await press(0);
      expect(mockItinerary.addPlaceToDay).not.toHaveBeenCalled();
      expect(tree.root.findAllByType(PlaceEditModal)).toHaveLength(0);
      await act(async () => tree.unmount());
    });

    it('묻는 사이 장소가 돌아왔으면 새로 넣지 않고 그 장소에 저장한다', async () => {
      const tree = await openThenChange(place, []);
      await save(tree, { memo: '메모' });
      mockItineraryEditor.days = [{ ...mockDays[0], places: [place] }];
      await act(async () =>
        tree.update(
          <ItineraryEditorScreen
            {...(tree.root.findByType(ItineraryEditorScreen).props as any)}
          />,
        ),
      );
      await press(1);
      expect(mockItinerary.addPlaceToDay).not.toHaveBeenCalled();
      expect(mockItinerary.updatePlaceDetails).toHaveBeenCalledWith(
        0,
        place.id,
        { memo: '메모' },
      );
      await act(async () => tree.unmount());
    });

    it('일차까지 지워졌으면 다른 날에 넣지 않고 저장하지 못했다고 알린다', async () => {
      const tree = await openThenChange(place, [], 999);
      await save(tree, { memo: '메모' });
      expect(mockShowAlert).not.toHaveBeenCalled();
      expect(showToastAfterClose).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error', text1: '저장하지 못했어요' }),
      );
      await act(async () => tree.unmount());
    });

    it('이미 지워진 장소를 또 삭제하면 되돌리기를 주지 않는다', async () => {
      const tree = await openThenChange(place, []);
      await act(async () =>
        tree.root.findByType(PlaceEditModal).props.onDelete(place.id),
      );
      expect(mockItineraryEditor.handleDeletePlace).toHaveBeenCalledWith(
        place.id,
      );
      await act(async () => tree.unmount());
    });

    it('그사이 서버 번호를 받은 장소는 새 번호로 저장한다', async () => {
      const added = { ...place, id: createTempPlaceId(), placeRefId: '100' };
      const tree = await openThenChange(added, [{ ...added, id: '77' }]);
      await act(async () =>
        tree.root
          .findByType(PlaceEditModal)
          .props.onSave({ ...added, memo: '메모' }),
      );
      expect(mockItinerary.updatePlaceDetails).toHaveBeenCalledWith(0, '77', {
        memo: '메모',
      });
      await act(async () => tree.unmount());
    });
  });

  it('연결 중 이름을 저장한 뒤 완료해도 REST로 같은 이름을 다시 덮어쓰지 않는다', async () => {
    mockWebSocket.isConnected = true;
    mockItineraryEditor.planMetadata = {
      planName: '이전 이름',
      adultCount: 3,
      childCount: 2,
    };
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    } as any;
    const route = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    await act(async () => {
      await tree!.root
        .findByType(ItineraryEditorScreenView)
        .props.onSaveTripName();
      await tree!.root.findByType(ItineraryEditorScreenView).props.onComplete();
    });
    expect(
      mockWebSocket.sendMessage.mock.calls.filter(call => call[1] === 'plan'),
    ).toHaveLength(1);
    expect(mockWebSocket.sendMessage).toHaveBeenCalledWith('update', 'plan', {
      planId: 'plan-123',
      planName: mockItineraryEditor.tripName,
      adultCount: 3,
      childCount: 2,
    });
    expect(axios.patch).not.toHaveBeenCalled();
    await act(async () => {
      tree!.unmount();
    });
  });

  it('권한이 없으면 편집을 막고 수락 후 권한이 갱신되면 같은 화면에서 연결한다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    mockPlanOwnership.isOwner = false;
    mockPlanOwnership.canEdit = false;

    const mockAddListener = jest.fn<
      () => jest.Mock,
      [string, (...args: any[]) => void]
    >(() => jest.fn());
    const mockNavigation = {
      addListener: mockAddListener,
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
      isFocused: () => true,
    } as any;

    const mockRoute = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    expect(tree!.root.findByType(EditAccessGate).props.visible).toBe(true);
    expect(mockWebSocket.connect).not.toHaveBeenCalled();

    const beforeRemoveHandler = mockAddListener.mock.calls.find(
      call => call[0] === 'beforeRemove',
    )?.[1];

    const mockPreventDefault = jest.fn();
    await act(async () => {
      beforeRemoveHandler!({
        preventDefault: mockPreventDefault,
        data: { action: { type: 'GO_BACK' } },
      });
    });

    expect(mockPreventDefault).not.toHaveBeenCalled();
    expect(mockShowAlert).not.toHaveBeenCalled();

    // 목록을 다시 받는 동안에도 화면이 걷혔다 덮이지 않는다.
    mockPlanOwnership.isResolved = false;
    await act(async () => {
      tree!.update(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });
    expect(tree!.root.findByType(EditAccessGate).props.visible).toBe(true);
    mockPlanOwnership.isResolved = true;

    mockPlanOwnership.isEditor = true;
    mockPlanOwnership.canEdit = true;
    await act(async () => {
      tree!.update(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });
    expect(tree!.root.findByType(EditAccessGate).props.visible).toBe(false);
    expect(mockWebSocket.connect).toHaveBeenCalledWith('plan-123');
    await act(async () => {
      tree!.unmount();
    });
  });

  it('로그인 전 작성하던 일정은 확인한 뒤에 나간다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];

    const mockAddListener = jest.fn<
      () => jest.Mock,
      [string, (...args: any[]) => void]
    >(() => jest.fn());
    const mockDispatch = jest.fn();
    const mockNavigation = {
      addListener: mockAddListener,
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: mockDispatch,
      setParams: jest.fn(),
    } as any;

    const mockRoute = {
      params: {
        isDraft: true,
        destination: '제주도',
      },
    } as any;

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    expect(mockAddListener).toHaveBeenCalledWith(
      'beforeRemove',
      expect.any(Function),
    );

    const beforeRemoveHandler = mockAddListener.mock.calls.find(
      call => call[0] === 'beforeRemove',
    )?.[1];

    expect(beforeRemoveHandler).toBeDefined();

    const mockPreventDefault = jest.fn();
    const mockAction = { type: 'GO_BACK' };
    const mockEvent = {
      preventDefault: mockPreventDefault,
      data: { action: mockAction },
    };

    await act(async () => {
      beforeRemoveHandler!(mockEvent);
    });

    expect(mockPreventDefault).toHaveBeenCalled();

    // 장소도 이름도 실시간 동기화로 이미 저장돼 있다. 겁주는 문구를 쓰지 않는다.
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '편집을 마칠까요?',
        buttons: expect.any(Array),
      }),
    );
    expect(mockShowAlert.mock.calls[0][0].message).not.toContain('저장되지');

    const alertOptions = mockShowAlert.mock.calls[0][0];
    const leaveButton = alertOptions.buttons.find(
      (btn: any) => btn.text === '나가기',
    );
    expect(leaveButton).toBeDefined();
    // 잃을 것이 없으니 빨간 단추로 세우지 않는다.
    expect(leaveButton.style).toBe('default');

    await act(async () => {
      leaveButton.onPress();
    });

    expect(mockDispatch).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(1200);
    });

    expect(mockDispatch).toHaveBeenCalledWith(mockAction);
    await act(async () => {
      tree.unmount();
    });
  });

  it('생성 직후 편집 화면에서 나가면 마이페이지 일정 영역으로 이동한다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];

    const mockAddListener = jest.fn<
      () => jest.Mock,
      [string, (...args: any[]) => void]
    >(() => jest.fn());
    const mockReplace = jest.fn();
    const mockDispatch = jest.fn();
    const mockNavigation = {
      addListener: mockAddListener,
      goBack: jest.fn(),
      navigate: jest.fn(),
      replace: mockReplace,
      dispatch: mockDispatch,
      setParams: jest.fn(),
    } as any;
    const mockRoute = {
      params: {
        planId: 'plan-created',
        destination: '제주도',
        createdFromHome: true,
      },
    } as any;

    await act(async () => {
      renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    const beforeRemoveHandler = mockAddListener.mock.calls.find(
      call => call[0] === 'beforeRemove',
    )?.[1];
    await act(async () => {
      beforeRemoveHandler!({
        preventDefault: jest.fn(),
        data: { action: { type: 'GO_BACK' } },
      });
    });
    expect(mockShowAlert).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1200);
    });

    expect(mockReplace).toHaveBeenCalledWith('Profile', {
      scrollToItinerary: true,
    });
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('저장된 일정은 묻지 않고 바로 나간다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const addListener = jest.fn<
      () => jest.Mock,
      [string, (...args: any[]) => void]
    >(() => jest.fn());
    const navigation = {
      addListener,
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
    } as any;
    const route = { params: { planId: 'plan-123' } } as any;
    await act(async () => {
      renderer.create(
        <ItineraryEditorScreen route={route} navigation={navigation} />,
      );
    });
    const preventDefault = jest.fn();
    await act(async () => {
      addListener.mock.calls.find(call => call[0] === 'beforeRemove')![1]({
        preventDefault,
        data: { action: { type: 'GO_BACK' } },
      });
    });
    expect(preventDefault).not.toHaveBeenCalled();
    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it('삭제 알림의 되돌리기는 실행 취소와 같은 길로 보낸다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    } as any;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen
          route={{ params: { planId: 'plan-123' } } as any}
          navigation={navigation}
        />,
      );
    });
    await act(async () =>
      tree.root
        .findByType(ItineraryEditorScreenView)
        .props.handleDeletePlace('p1'),
    );
    const [placeId, onUndo] =
      mockItineraryEditor.handleDeletePlace.mock.calls.at(-1)!;
    expect(placeId).toBe('p1');
    await act(async () => onUndo());
    expect(mockWebSocket.sendMessage).toHaveBeenCalledWith('undo', 'history', null);
    await act(async () => {
      tree.unmount();
    });
  });

  it('장소 정보를 닫으면 시간·메모 수정 창으로 돌아온다', async () => {
    const place = { ...mockDays[0].places[0], placeRefId: '100' };
    mockItineraryEditor.days = [{ ...mockDays[0], places: [place] }];
    mockItineraryEditor.selectedDay = mockItineraryEditor.days[0];
    const navigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    } as any;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen
          route={{ params: { planId: 'plan-123' } } as any}
          navigation={navigation}
        />,
      );
    });
    const modal = () => tree.root.findByType(PlaceEditModal).props;
    await act(async () => {
      tree.root
        .findByType(ItineraryEditorScreenView)
        .props.onOpenDetail(place);
    });
    await act(async () => modal().onShowDetail());
    expect(modal().visible).toBe(false);
    const detail = tree.root.findByType(PlaceDetailSheet).props;
    expect(detail.visible).toBe(true);
    // 이미 넣은 장소라 넣기 버튼은 없다.
    expect(detail.onAdd).toBeUndefined();
    await act(async () => detail.onClose());
    expect(modal().visible).toBe(true);
    await act(async () => {
      tree.unmount();
    });
  });

  it('일정 ID 없이 열리면 새로 만들지 않고 안내한 뒤 돌아간다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];

    const mockNavigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
    } as any;

    // 모든 진입 경로가 먼저 일정을 만들어 ID를 넘긴다. ID가 없는 진입은 비정상이다.
    const mockRoute = { params: { destination: '제주도' } } as any;

    await act(async () => {
      renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '일정을 열 수 없어요' }),
    );
    expect(mockNavigation.goBack).not.toHaveBeenCalled();

    const confirm = mockShowAlert.mock.calls[0][0].buttons.find(
      (btn: any) => btn.text === '확인',
    );
    act(() => confirm.onPress());
    expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('does not show warning alert when completed via onComplete', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];

    const mockAddListener = jest.fn<
      () => jest.Mock,
      [string, (...args: any[]) => void]
    >(() => jest.fn());
    const mockNavigation = {
      addListener: mockAddListener,
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
    } as any;

    const mockRoute = {
      params: {
        planId: 'plan-123',
        destination: '제주도',
      },
    } as any;

    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    const viewComponent = rendererInstance!.root.findByType(
      ItineraryEditorScreenView,
    );
    expect(viewComponent).toBeDefined();

    await act(async () => {
      viewComponent.props.onComplete();
    });

    const beforeRemoveHandler = mockAddListener.mock.calls.find(
      call => call[0] === 'beforeRemove',
    )?.[1];
    expect(beforeRemoveHandler).toBeDefined();

    const mockPreventDefault = jest.fn();
    const mockEvent = {
      preventDefault: mockPreventDefault,
      data: { action: { type: 'GO_BACK' } },
    };

    await act(async () => {
      beforeRemoveHandler!(mockEvent);
    });

    expect(mockPreventDefault).not.toHaveBeenCalled();
    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it('최초 방 입장과 소켓 재연결 후 최신 일정을 조회한다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    mockWebSocket.isConnected = true;

    const mockNavigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
    } as any;

    const mockRoute = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;

    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });
    expect(mockItineraryEditor.fetchPlanDetails).toHaveBeenCalledTimes(1);

    mockWebSocket.isConnected = false;
    await act(async () => {
      rendererInstance!.update(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });
    expect(mockItineraryEditor.fetchPlanDetails).toHaveBeenCalledTimes(1);

    mockWebSocket.isConnected = true;
    await act(async () => {
      rendererInstance!.update(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    expect(mockItineraryEditor.fetchPlanDetails).toHaveBeenCalledTimes(2);
  });

  it('제목을 다시 저장해도 값이 그대로면 요청을 한 번만 보낸다', async () => {
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    mockItineraryEditor.tripName = '제주도 여행';
    mockItineraryEditor.planMetadata = {};

    const mockNavigation = {
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
    } as any;

    const mockRoute = {
      params: { planId: 'plan-123', destination: '제주도' },
    } as any;

    let rendererInstance: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      rendererInstance = renderer.create(
        <ItineraryEditorScreen route={mockRoute} navigation={mockNavigation} />,
      );
    });

    const viewComponent = rendererInstance!.root.findByType(
      ItineraryEditorScreenView,
    );

    await act(async () => {
      await viewComponent.props.onSaveTripName();
    });
    await act(async () => {
      await viewComponent.props.onSaveTripName();
    });

    const planUpdateCalls = mockWebSocket.sendMessage.mock.calls.filter(
      (call: any[]) => call[0] === 'update' && call[1] === 'plan',
    );
    expect(planUpdateCalls).toHaveLength(1);
  });
});

// 웹 Create2에 맞춘 자리들. 되돌아가면 여기서 걸린다.
describe('웹과 맞춘 일정 편집 문구', () => {
  it('갈래 탭 채움 색이 갈래마다 다르다', () => {
    const fills = Object.values(TAB_FILL);
    expect(fills).toHaveLength(5);
    // 갈래 셋은 서로 달라야 색으로 가릴 수 있다. 직접 추가·검색은 동작이라 같은 색을 쓴다.
    expect(
      new Set(['관광지', '숙소', '식당'].map(tab => TAB_FILL[tab])).size,
    ).toBe(3);
    expect(TAB_FILL['직접 추가']).toBe(TAB_FILL['검색']);
    // 흰 글자를 얹으므로 500 계열(밝은 쪽)이 섞이면 안 된다.
    expect(fills).not.toContain('#84cc16');
    expect(TAB_FILL['관광지']).toBe('#4D7C0F');
  });

  it('놓을 자리 안내가 이름 뒤에 조사를 붙이지 않는다', () => {
    const source = readEditorViewSource();

    expect(source).toContain("'{pendingPlace.name}' {keepWords('넣을 시간에 끌어다 놓아 주세요')}");
    // 폰에는 클릭이 없고, '우도'을처럼 받침을 안 보는 조사도 쓰지 않는다.
    expect(source).not.toContain('클릭해 주세요');
    expect(source).not.toContain("'을 배치할");
  });
});

// 워클릿은 UI 스레드에서 돈다. 거기에는 JS 스레드의 함수가 없어서
// useAnimatedStyle 안에서 normalize를 부르면 공유 값이 바뀌는 순간
// "[Worklets] Tried to synchronously call a non-worklet function `sf`"로 죽는다.
// 첫 렌더는 JS 스레드에서 계산되므로 멀쩡해 보이고, 웹이 장소를 더해
// 블록 위치가 밀릴 때처럼 공유 값이 움직여야 터진다 — 그래서 소스로 막는다.
describe('워클릿 안에서 JS 전용 함수를 부르지 않는다', () => {
  const source = readEditorViewSource();

  const workletBodies = () => {
    const bodies: string[] = [];
    const opener =
      /use(?:AnimatedStyle|DerivedValue|AnimatedProps|AnimatedReaction)\(/g;
    let match: RegExpExecArray | null;
    while ((match = opener.exec(source))) {
      let depth = 0;
      let index = match.index + match[0].length - 1;
      const start = index;
      do {
        const char = source[index];
        if (char === '(') depth += 1;
        if (char === ')') depth -= 1;
        index += 1;
      } while (depth > 0 && index < source.length);
      bodies.push(source.slice(start, index));
    }
    return bodies;
  };

  it('화면에서 워클릿을 찾아낸다', () => {
    expect(workletBodies().length).toBeGreaterThan(4);
  });

  it('useAnimatedStyle 안에 normalize 호출이 없다', () => {
    const offenders = workletBodies().filter(body =>
      /\b(normalize|sf|sp)\(/.test(body),
    );
    expect(offenders).toEqual([]);
  });

  it('워클릿이 쓰는 치수는 모듈 상수로 미리 잰다', () => {
    expect(source).toContain('TIMELINE_BLOCK_LEFT');
    expect(source).toContain('TIMELINE_BLOCK_RIGHT');
  });
});

describe('일정 편집기 제스처 및 UI 동작 개선', () => {
  const source = readEditorViewSource();

  it('장소 추가 시트는 마지막으로 잰 몸통 크기에 맞춰 처음 높이를 연다', () => {
    // 화면이 뜨는 동안 몸통이 여러 번 재어지는데, 처음 잰 값에 굳으면
    // 시트가 접힌 채로 열린 것처럼 보였다. 손잡이를 잡기 전까지 다시 연다.
    expect(source).toContain('getSheetSnaps(nextMax)[sheetStartSnap.current]');
    expect(source).toContain('sheetTouched');
    expect(source).not.toContain('if (!sheetInited.current &&');
  });

  it('시트 최대 높이는 JS에서 ref로 읽는다', () => {
    // 공유값에 쓴 값을 JS에서 곧바로 되읽으면 아직 반영되지 않은 0이 나온다.
    // 그 0이 setSheetHeight의 상한이 되어 처음 높이가 통째로 잘렸다.
    const reads = source.match(/sheetMax\.value(?!\s*=)/g) ?? [];
    // 되읽는 곳은 플로팅 단추 묶음의 워클릿에서만 허용한다.
    expect(reads).toHaveLength(1);
    expect(source).toContain('Math.min(sheetMaxRef.current, height)');
    expect(source).toContain('getSheetSnaps(sheetMaxRef.current)');
  });

  it('중복 라벨(movingPlace)이 제거되었다', () => {
    expect(source).not.toContain('styles.movingPlace');
    expect(source).not.toContain('movingPlaceName');
  });

  it('실행 취소·다시 실행은 시간표 위에 뜨지 않고 제목 줄에 있다', () => {
    expect(source).not.toContain('styles.floatingHistoryContainer');
    expect(source).toContain('testID="btn-undo"');
    expect(source).toContain('testID="btn-redo"');
    expect(source).not.toContain('styles.sheetTopBar');
  });

  it('카드 이동 제스처에 activateAfterLongPress가 설정되어 스크롤과 분리된다', () => {
    expect(source).toContain('.activateAfterLongPress(200)');
    expect(source).toContain('scrollEnabled={!isItemDragging && !isDragging}');
  });

  it('장소 추가 시 터치 오프셋 보정(FINGER_TARGET_OFFSET)과 Math.floor를 적용한다', () => {
    expect(source).toContain('FINGER_TARGET_OFFSET = 20');
    expect(source).toContain('Math.floor(minutes / 15) * 15');
  });

  it('카드 드래그 중 의도치 않은 시간표 스크롤을 유발하던 startScrollInterval이 제거되었다', () => {
    expect(source).not.toContain('startScrollInterval');
    expect(source).not.toContain('clearScrollInterval');
  });

  it('다른 아이템 드래그 또는 새 장소 배치 중에는 카드 제스처가 비활성화된다', () => {
    expect(source).toContain('draggingPlaceId !== place.id');
    expect(source).toContain('.enabled(!disabled)');
  });

  it('카드 삭제 시 구식 수평 슬라이드 대신 마이크로 축소 및 침강 애니메이션과 중복 인터랙션 차단이 적용된다', () => {
    expect(source).not.toContain('exitTranslateX');
    expect(source).toContain('exitTranslateY');
    expect(source).toContain('Easing.bezier(0.25, 1, 0.5, 1)');
    expect(source).toContain("pointerEvents={isDeleting || isMuted ? 'none' : 'auto'}");
    expect(source).toContain('isDeletingRef.current');
  });

  it('장소 추가 시트가 날씨 띠 바로 밑까지 최대 확장되는 3단계로 붙는다', () => {
    expect(source).toContain(
      '(hasTopBand ? WEATHER_BAND_HEIGHT : normalize(8)) +',
    );
    // 놓을 자리 안내 띠의 취소를 시트가 가리지 않는다.
    expect(source).toContain('(hasPlacementBand ? PLACEMENT_BAND_HEIGHT : 0)');
  });
});

describe('ItineraryEditorScreen - 비회원 임시 일정 완료', () => {
  const { useAuthStore } = require('../../../../store/useAuthStore');
  const { useLoginPromptStore } = require('../../../../store/useLoginPromptStore');
  const { loadGuestDraft, clearGuestDraft } = require('../../utils/guestDraft');

  const navigation = () =>
    ({
      addListener: jest.fn(() => jest.fn()),
      goBack: jest.fn(),
      navigate: jest.fn(),
      dispatch: jest.fn(),
      setParams: jest.fn(),
      isFocused: () => true,
    }) as any;
  const draftRoute = {
    params: {
      isDraft: true,
      destination: '제주도',
      travelId: 3,
      adults: 2,
      children: 1,
      startDate: '2024-08-01',
      endDate: '2024-08-02',
    },
  } as any;

  const mount = async (nav: any) => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ItineraryEditorScreen route={draftRoute} navigation={nav} />,
      );
    });
    return tree;
  };
  const view = (tree: renderer.ReactTestRenderer) =>
    tree.root.findByType(ItineraryEditorScreenView);

  beforeEach(async () => {
    jest.clearAllMocks();
    mockShowAlert.mockClear();
    mockItineraryEditor.days = mockDays;
    mockItineraryEditor.selectedDay = mockDays[0];
    mockPlanOwnership.isOwner = false;
    mockPlanOwnership.canEdit = false;
    mockWebSocket.isConnected = false;
    useAuthStore.setState({ user: null });
    useLoginPromptStore.getState().dismiss();
    await clearGuestDraft();
    (axios.post as jest.Mock).mockResolvedValue({ data: { planId: 'srv-1' } });
  });

  // 로그인 직후 AppNavigator의 전환 훅이 하는 일: 대기 행동을 꺼내 실행한다.
  const loginAndResume = async () => {
    await act(async () => {
      useLoginPromptStore.getState().confirm();
      useAuthStore.setState({ user: { userId: 'u1', nickname: 'T', email: 't@t.com' } });
      useLoginPromptStore.getState().takePendingAction()?.();
    });
  };

  it('일정 번호가 없어도 임시 일정이면 안내 없이 편집 화면을 연다', async () => {
    const tree = await mount(navigation());
    expect(mockShowAlert).not.toHaveBeenCalled();
    expect(mockWebSocket.connect).not.toHaveBeenCalled();
    await act(async () => tree.unmount());
  });

  it('비회원이 완료를 누르면 서버에 만들지 않고 저장용 로그인 유도 시트를 띄운다', async () => {
    const tree = await mount(navigation());
    await act(async () => {
      await view(tree).props.onComplete();
    });

    expect(useLoginPromptStore.getState().reason).toBe('savePlan');
    expect(axios.post).not.toHaveBeenCalled();
    // 기기에는 바로 저장해 둔다.
    await expect(loadGuestDraft()).resolves.toMatchObject({ destination: '제주도' });
    await act(async () => tree.unmount());
  });

  it('로그인하면 임시 일정을 서버에 한 번 저장하고 일정 보기로 보낸다', async () => {
    const nav = navigation();
    const tree = await mount(nav);
    await act(async () => {
      await view(tree).props.onComplete();
    });

    await loginAndResume();
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
    });

    const posts = (axios.post as jest.Mock).mock.calls.filter(call =>
      String(call[0]).includes('/api/plan/full'),
    );
    expect(posts).toHaveLength(1);
    expect(posts[0][1].planFrame).toEqual({
      destinationId: 3,
      adultCount: 2,
      childCount: 1,
    });
    expect(posts[0][1].timetablePlaceBlocks.map((b: any) => b.placeName)).toContain(
      '제주국제공항',
    );
    expect(nav.setParams).toHaveBeenCalledWith(
      expect.objectContaining({ planId: 'srv-1' }),
    );
    expect(nav.navigate).toHaveBeenCalledWith(
      'ItineraryView',
      expect.objectContaining({ planId: 'srv-1' }),
    );
    await expect(loadGuestDraft()).resolves.toBeNull();
    await act(async () => tree.unmount());
  });

  it('저장하는 동안 화면을 덮지 않고 완료 버튼에 진행을 보여 준다', async () => {
    let finish!: (value: unknown) => void;
    (axios.post as jest.Mock).mockImplementation(
      () => new Promise(resolve => (finish = resolve)),
    );
    const tree = await mount(navigation());
    await act(async () => {
      await view(tree).props.onComplete();
    });
    await loginAndResume();
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
    });

    const button = tree.root.findByProps({ accessibilityLabel: '저장하는 중' });
    expect(button.props.disabled).toBe(true);
    expect(
      tree.root.findAllByProps({ testID: 'mock-airplane-loading' }),
    ).toHaveLength(0);

    await act(async () => {
      finish({ data: { planId: 'srv-1' } });
      await new Promise(resolve => setTimeout(resolve, 20));
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '저장하는 중' }),
    ).toHaveLength(0);
    await act(async () => tree.unmount());
  });

  it('저장에 실패하면 알리고 임시 일정은 그대로 둔다', async () => {
    (axios.post as jest.Mock).mockRejectedValue(new Error('503'));
    const nav = navigation();
    const tree = await mount(nav);
    await act(async () => {
      await view(tree).props.onComplete();
    });

    await loginAndResume();
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
    });

    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: '일정을 저장하지 못했어요' }),
    );
    expect(nav.navigate).not.toHaveBeenCalledWith('ItineraryView', expect.anything());
    await expect(loadGuestDraft()).resolves.not.toBeNull();

    // 완료를 눌러 저장하던 중이었으므로 다시 시도해 성공하면 일정 보기로 간다.
    (axios.post as jest.Mock).mockResolvedValue({ data: { planId: 'srv-1' } });
    const alert = mockShowAlert.mock.calls.at(-1)[0];
    await act(async () => {
      alert.buttons[1].onPress();
      await new Promise(resolve => setTimeout(resolve, 20));
    });
    expect(nav.navigate).toHaveBeenCalledWith(
      'ItineraryView',
      expect.objectContaining({ planId: 'srv-1' }),
    );
    await act(async () => tree.unmount());
  });

  it('이름을 모두 지우고 끝내면 고치기 전 이름으로 되돌린다', async () => {
    const original = { ...mockItineraryEditor };
    const nav = navigation();
    const tree = await mount(nav);
    const rerender = () =>
      act(async () => {
        tree.update(<ItineraryEditorScreen route={draftRoute} navigation={nav} />);
      });
    mockItineraryEditor.isEditingTripName = true;
    mockItineraryEditor.tripName = '';
    await rerender();
    await act(async () => {
      await view(tree).props.onSaveTripName();
    });
    expect(mockItineraryEditor.setTripName).toHaveBeenLastCalledWith('제주도 여행');
    Object.assign(mockItineraryEditor, original);
    await act(async () => tree.unmount());
  });

  it('이미 로그인한 채로 임시 일정을 열면 자동으로 서버에 저장하지만 일정 보기로는 보내지 않는다', async () => {
    useAuthStore.setState({ user: { userId: 'u1', nickname: 'T', email: 't@t.com' } });
    const nav = navigation();
    const tree = await mount(nav);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
    });

    const posts = (axios.post as jest.Mock).mock.calls.filter(call =>
      String(call[0]).includes('/api/plan/full'),
    );
    expect(posts).toHaveLength(1);
    expect(nav.setParams).toHaveBeenCalledWith(
      expect.objectContaining({ planId: 'srv-1' }),
    );
    expect(nav.navigate).not.toHaveBeenCalledWith('ItineraryView', expect.anything());
    await act(async () => tree.unmount());
  });

  it('저장에 성공한 뒤 화면을 나가도 자동 저장이 지운 임시 일정을 되살리지 않는다', async () => {
    // 서버 저장이 진행되는 동안 일정이 화면에 불러와져 자동 저장이 켜지는 경우를 재현한다.
    // 보관함에 이미 있는 임시 일정을 불러와 연 경우다(앱을 다시 켜고 '불러오기').
    const { saveGuestDraft, createGuestDraft } = require('../../utils/guestDraft');
    const stored = createGuestDraft({
      destination: '제주도',
      destinationId: 3,
      startDate: new Date(2024, 7, 1),
      endDate: new Date(2024, 7, 1),
      adults: 2,
      children: 1,
    });
    stored.days[0].places = [
      {
        id: 'temp_1',
        name: '제주국제공항',
        type: '기타',
        startTime: '09:30',
        endTime: '10:30',
        address: '',
        imageUrl: '',
        latitude: 0,
        longitude: 0,
      },
    ];
    await saveGuestDraft(stored);
    (mockItineraryEditor as any).isInitialPlanLoading = true;
    let release!: () => void;
    (axios.post as jest.Mock).mockImplementationOnce(
      () =>
        new Promise(resolve => {
          release = () => resolve({ data: { planId: 'srv-1' } });
        }),
    );
    useAuthStore.setState({ user: { userId: 'u1', nickname: 'T', email: 't@t.com' } });
    const nav = navigation();
    const tree = await mount(nav);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    (mockItineraryEditor as any).isInitialPlanLoading = false;
    await act(async () => {
      tree.update(<ItineraryEditorScreen route={draftRoute} navigation={nav} />);
    });
    await act(async () => {
      release();
      await new Promise(resolve => setTimeout(resolve, 20));
    });
    await expect(loadGuestDraft()).resolves.toBeNull();

    // 화면이 닫히며 대기 중이던 변경을 저장하는 정리 단계가 돌아도 보관함은 비어 있어야 한다.
    await act(async () => tree.unmount());
    await expect(loadGuestDraft()).resolves.toBeNull();
    delete (mockItineraryEditor as any).isInitialPlanLoading;
  });

  it.each([
    ['onOpenShare', 'share'],
    ['onOpenChecklist', 'checklist'],
    ['onOpenChatbot', 'chatbot'],
    ['onOpenMap', 'route'],
  ])('비회원이 %s를 누르면 열지 않고 %s 로그인 유도 시트를 띄운다', async (prop, reason) => {
    const tree = await mount(navigation());
    await act(async () => {
      view(tree).props[prop]();
    });
    expect(useLoginPromptStore.getState().reason).toBe(reason);
    await act(async () => tree.unmount());
  });
});
