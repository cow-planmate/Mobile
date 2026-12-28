import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import HomeScreen from '../HomeScreen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  addListener: jest.fn(() => () => {}),
  setParams: jest.fn(),
} as any;

jest.mock('../../../../navigation/navigationRef', () => ({
  navigationRef: { isReady: () => false },
}));
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (effect: () => void) => {
      React.useEffect(() => {
        effect();
      }, []);
    },
    useNavigation: () => ({ goBack: jest.fn(), navigate: mockNavigate }),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiSet: jest.fn(() => Promise.resolve()),
  multiRemove: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-date-picker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return (props: any) => React.createElement(View, props);
});

let mockUser: unknown = null;
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: mockUser }),
}));

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

const mockMutateAsync = jest.fn(() => Promise.resolve({ planId: 'server-1' }));
jest.mock('../../../../hooks/usePlanQueries', () => ({
  useCreateFullPlan: () => ({ mutateAsync: mockMutateAsync }),
}));

jest.mock('../../../../api/trips', () => ({
  getPendingInvitations: jest.fn(() => Promise.resolve([])),
}));

jest.mock('../../../social/api', () => ({
  fetchFriendRequests: jest.fn(() =>
    Promise.resolve({ items: [], totalElements: 0 }),
  ),
}));

jest.mock('../../../../hooks/useFcmNotifications', () => ({
  useFcmNotifications: jest.fn(),
  IS_FCM_RUNTIME_ENABLED: false,
}));
jest.mock('../../../../hooks/useInvitationSse', () => ({
  useInvitationSse: jest.fn(),
}));

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Bus: (props: any) => React.createElement(View, props),
    Car: (props: any) => React.createElement(View, props),
  };
});
jest.mock('@fortawesome/react-native-fontawesome', () => ({
  FontAwesomeIcon: () => null,
}));
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: any) => React.createElement(View, null, children),
    SafeAreaView: ({ children }: any) => React.createElement(View, null, children),
    useSafeAreaInsets: () => inset,
  };
});

const mockSaveGuestDraft = jest.fn(() => Promise.resolve());
const mockLoadGuestDraft = jest.fn<Promise<unknown>, []>(() => Promise.resolve(null));
jest.mock('../../../itinerary', () => ({
  ...jest.requireActual('../../../itinerary'),
  saveGuestDraft: (...args: unknown[]) => mockSaveGuestDraft(...(args as [])),
  loadGuestDraft: () => mockLoadGuestDraft(),
}));

const filled = async (view: any) => {
  await ReactTestRenderer.act(async () => {
    view.props.onSelectLocation('제주도', 3);
    view.props.onConfirmCalendar({
      startDate: new Date(2026, 11, 1),
      endDate: new Date(2026, 11, 2),
    });
    view.props.onConfirmPax({ adults: 2, children: 1 });
  });
};

describe('HomeScreen - 비회원 일정 만들기', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  const view = () =>
    tree.root.findByType(require('../HomeScreen.view').HomeScreenView);

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockUser = null;
    mockLoadGuestDraft.mockResolvedValue(null);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <HomeScreen navigation={mockNavigation} route={{} as any} />
        </QueryClientProvider>,
      );
    });
  });

  afterEach(() => {
    ReactTestRenderer.act(() => tree.unmount());
    jest.useRealTimers();
  });

  it('서버에 만들지 않고 임시 일정을 저장한 뒤 편집 화면을 연다', async () => {
    await filled(view());
    await ReactTestRenderer.act(async () => {
      await view().props.onCreateItinerary();
    });

    expect(mockMutateAsync).not.toHaveBeenCalled();
    expect(mockSaveGuestDraft).toHaveBeenCalledTimes(1);
    expect(mockSaveGuestDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        destination: '제주도',
        destinationId: 3,
        adults: 2,
        children: 1,
        days: [
          expect.objectContaining({ date: '2026-12-01' }),
          expect.objectContaining({ date: '2026-12-02' }),
        ],
      }),
    );
    expect(mockNavigate).toHaveBeenCalledWith(
      'ItineraryEditor',
      expect.objectContaining({
        isDraft: true,
        destination: '제주도',
        travelId: 3,
        adults: 2,
        children: 1,
      }),
    );
    expect(mockNavigate.mock.calls[0][1].planId).toBeUndefined();
    expect(mockNavigate.mock.calls[0][1].createdFromHome).toBeUndefined();
  });

  it('장소가 담긴 임시 일정이 있으면 지워진다고 먼저 확인한다', async () => {
    mockLoadGuestDraft.mockResolvedValue({
      version: 1,
      planName: '부산',
      destination: '부산',
      destinationId: 2,
      adults: 1,
      children: 0,
      days: [
        {
          date: '2026-11-20',
          places: [{ id: 'temp_1', name: '해운대' }],
        },
      ],
      updatedAt: 1,
    });
    await filled(view());
    await ReactTestRenderer.act(async () => {
      await view().props.onCreateItinerary();
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockSaveGuestDraft).not.toHaveBeenCalled();
    const alert = mockShowAlert.mock.calls[0][0];
    expect(alert.title).toBe('새로 만들까요?');
    expect(alert.buttons.map((b: { text: string }) => b.text)).toEqual([
      '취소',
      '새로 만들기',
    ]);

    await ReactTestRenderer.act(async () => {
      await alert.buttons[1].onPress();
    });
    expect(mockSaveGuestDraft).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(
      'ItineraryEditor',
      expect.objectContaining({ isDraft: true }),
    );
  });

  it('장소가 없는 임시 일정은 확인 없이 덮어쓴다', async () => {
    mockLoadGuestDraft.mockResolvedValue({
      version: 1,
      planName: '부산',
      destination: '부산',
      destinationId: 2,
      adults: 1,
      children: 0,
      days: [{ date: '2026-11-20', places: [] }],
      updatedAt: 1,
    });
    await filled(view());
    await ReactTestRenderer.act(async () => {
      await view().props.onCreateItinerary();
    });

    expect(mockShowAlert).not.toHaveBeenCalled();
    expect(mockSaveGuestDraft).toHaveBeenCalledTimes(1);
  });

  const shownTexts = () =>
    tree.root
      .findAll(node => (node.type as unknown) === 'Text')
      .map(node => [node.props.children].flat().join(''));

  it('명소를 권할 때 지역 이름을 보이고, 사진이 없는 여행지는 사진 카드를 뺀다', async () => {
    expect(shownTexts().some(t => /^\S.* 여행은 어떠세요\?$/.test(t))).toBe(true);

    await ReactTestRenderer.act(async () => {
      view().props.onSelectLocation('세종', 17, '세종');
    });
    expect(shownTexts().some(t => t.includes('명소'))).toBe(false);
  });

  it('임시 일정을 저장하면 첫 화면에 이어 하는 줄이 나온다', async () => {
    const { saveGuestDraft } = jest.requireActual(
      '../../../itinerary/utils/guestDraft',
    );
    expect(shownTexts()).not.toContain('이어서 만들기');
    await ReactTestRenderer.act(async () => {
      await saveGuestDraft({
        version: 1,
        planName: '부산',
        destination: '부산',
        destinationId: 2,
        adults: 1,
        children: 0,
        days: [
          { date: '2026-11-20', places: [{ id: 'temp_1', name: '해운대' }] },
        ],
      });
    });
    expect(shownTexts()).toEqual(
      expect.arrayContaining(['작성하던 부산 일정', '1곳 담음', '이어서 만들기']),
    );
  });

  describe('빈 칸이 있을 때', () => {
    const press = async () => {
      await ReactTestRenderer.act(async () => {
        await view().props.onCreateItinerary();
      });
    };

    const expectNothingHappened = () => {
      expect(mockShowAlert).not.toHaveBeenCalled();
      expect(view().props.isSearchModalVisible).toBe(false);
      expect(view().props.isCalendarVisible).toBe(false);
      expect(view().props.isPaxModalVisible).toBe(false);
      expect(mockSaveGuestDraft).not.toHaveBeenCalled();
      expect(mockMutateAsync).not.toHaveBeenCalled();
    };

    it('아무것도 채우지 않으면 안내 창도 시트도 열지 않는다', async () => {
      await press();

      expectNothingHappened();
    });

    it('여행지만 채웠으면 안내 창도 시트도 열지 않는다', async () => {
      await ReactTestRenderer.act(async () => {
        view().props.onSelectLocation('제주도', 3);
      });
      await press();

      expectNothingHappened();
    });

    it('여행지와 기간만 채웠으면 안내 창도 시트도 열지 않는다', async () => {
      await ReactTestRenderer.act(async () => {
        view().props.onSelectLocation('제주도', 3);
        view().props.onConfirmCalendar({
          startDate: new Date(2026, 11, 1),
          endDate: new Date(2026, 11, 2),
        });
      });
      await press();

      expectNothingHappened();
    });

    it('로그인한 사용자도 안내 창도 시트도 열지 않고 서버에 만들지 않는다', async () => {
      mockUser = { userId: 'u1', nickname: 'T', email: 't@t.com' };
      await ReactTestRenderer.act(async () => {
        tree.update(
          <QueryClientProvider client={new QueryClient()}>
            <HomeScreen navigation={mockNavigation} route={{} as any} />
          </QueryClientProvider>,
        );
      });
      await press();

      expectNothingHappened();
    });
  });

  it('로그인한 사용자는 기존대로 서버에 만든다', async () => {
    mockUser = { userId: 'u1', nickname: 'T', email: 't@t.com' };
    await ReactTestRenderer.act(async () => {
      tree.update(
        <QueryClientProvider client={new QueryClient()}>
          <HomeScreen navigation={mockNavigation} route={{} as any} />
        </QueryClientProvider>,
      );
    });
    await filled(view());
    await ReactTestRenderer.act(async () => {
      await view().props.onCreateItinerary();
    });

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockSaveGuestDraft).not.toHaveBeenCalled();
  });
});
