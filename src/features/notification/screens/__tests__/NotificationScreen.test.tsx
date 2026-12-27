import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import NotificationScreen from '../NotificationScreen';
import {
  acceptInvitation,
  getPendingInvitations,
  rejectInvitation,
} from '../../../../api/trips';
import { fetchFriendRequests, respondFriendRequest } from '../../../social/api';

jest.mock('../../../../api/trips', () => ({
  getPendingInvitations: jest.fn(),
  acceptInvitation: jest.fn(),
  rejectInvitation: jest.fn(),
}));
jest.mock('../../../social/api', () => ({
  fetchFriendRequests: jest.fn(),
  respondFriendRequest: jest.fn(),
}));
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: { userId: 'me' } }),
}));
let mockIsOn: boolean | null = true;
const mockTurnOn = jest.fn(() => Promise.resolve('on'));
jest.mock('../../../../hooks/useNotificationPermission', () => ({
  useNotificationPermission: () => mockIsOn,
  turnOnNotifications: () => mockTurnOn(),
}));
const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));
// 창의 틀 대신 안의 내용만 그린다.
jest.mock('../../../../components/modals/PopupModal', () => {
  const { View } = require('react-native');
  return ({ visible, leading, children, footer }: any) =>
    visible ? (
      <View testID="dialog">
        {leading}
        {children}
        {footer}
      </View>
    ) : null;
});

const INVITE = {
  requestId: 1,
  senderNickname: '지수',
  planId: '31',
  planName: '제주 가족 여행',
  type: 'INVITE',
};
const REQUEST = {
  requestId: 2,
  senderNickname: '현우',
  planId: '32',
  planName: '부산 먹방 여행',
  type: 'REQUEST',
};
// 일정 요청과 번호가 같아도 섞이지 않아야 한다.
const FRIEND = { id: 1, requester: { userId: 'u1', nickname: '민준' } };
const friends = (...items: unknown[]) => ({
  items,
  totalElements: items.length,
});

const navigation = { navigate: jest.fn(), goBack: jest.fn() } as any;
let tree: renderer.ReactTestRenderer;
let queryClient: QueryClient;

const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) {
      await new Promise(resolve => setTimeout(resolve, 5));
    }
  });
const render = async () => {
  await act(async () => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        <NotificationScreen navigation={navigation} route={{} as any} />
      </QueryClientProvider>,
    );
  });
  await flush();
};
const textOf = (node: any): string =>
  typeof node === 'string'
    ? node.replace(/\u2060/g, '')
    : node.children.map(textOf).join('');
const texts = () => tree.root.findAllByType(Text).map(textOf);
const buttons = (label: string) =>
  tree.root.findAll(
    node =>
      typeof node.type !== 'string' &&
      !!node.props.onPress &&
      !!node.props.accessibilityRole &&
      textOf(node).startsWith(label),
  );
const press = async (label: string) => {
  await act(async () => {
    buttons(label)[0].props.onPress();
  });
  await flush();
};
const dialogOpen = () => tree.root.findAllByProps({ testID: 'dialog' }).length > 0;

beforeEach(() => {
  jest.clearAllMocks();
  mockIsOn = true;
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  (getPendingInvitations as jest.Mock).mockResolvedValue([INVITE, REQUEST]);
  (fetchFriendRequests as jest.Mock).mockResolvedValue(friends(FRIEND));
  (acceptInvitation as jest.Mock).mockResolvedValue(undefined);
  (rejectInvitation as jest.Mock).mockResolvedValue(undefined);
  (respondFriendRequest as jest.Mock).mockResolvedValue(undefined);
});
afterEach(() => {
  act(() => tree.unmount());
  queryClient.clear();
});

describe('NotificationScreen', () => {
  it('일정 요청과 친구 요청을 함께 보이고 탭으로 나눈다', async () => {
    await render();
    expect(getPendingInvitations).toHaveBeenCalledTimes(1);
    expect(fetchFriendRequests).toHaveBeenCalledTimes(1);
    expect(texts()).toEqual(
      expect.arrayContaining([
        '지수님이 제주 가족 여행 일정에 초대했어요.',
        '현우님이 부산 먹방 여행 일정을 함께 편집하고 싶어 해요.',
        '민준님이 친구 요청을 보냈어요.',
      ]),
    );
    await press('친구1');
    expect(texts()).toContain('민준님이 친구 요청을 보냈어요.');
    expect(texts()).not.toContain('일정 초대');
  });

  it('알림이 꺼져 있는 동안만 켜기 줄을 보이고, 켜지면 알린다', async () => {
    mockIsOn = null;
    await render();
    expect(texts()).not.toContain('알림이 꺼져 있어요');
    act(() => tree.unmount());

    mockIsOn = false;
    await render();
    expect(texts()).toContain('알림이 꺼져 있어요');
    await press('알림 켜기');
    expect(mockTurnOn).toHaveBeenCalledTimes(1);

    mockIsOn = true;
    await press('일정2');
    expect(texts()).not.toContain('알림이 꺼져 있어요');
    expect(Toast.show).toHaveBeenCalledTimes(1);
    expect(Toast.show).toHaveBeenCalledWith({
      type: 'success',
      text1: '알림을 켰어요',
    });
  });

  it('초대를 수락하면 창을 닫고 그 일정의 편집 화면으로 간다', async () => {
    await render();
    await press('일정 초대');
    expect(texts()).toContain('일정 초대를 수락할까요?');
    await press('수락');

    expect(acceptInvitation).toHaveBeenCalledWith(1);
    expect(navigation.navigate).toHaveBeenCalledWith('ItineraryEditor', {
      planId: '31',
    });
    expect(Toast.show).not.toHaveBeenCalled();
    expect(dialogOpen()).toBe(false);
    expect(texts()).not.toContain('일정 초대');
  });

  it('편집 권한 요청을 수락하면 화면에 남아 토스트로 알린다', async () => {
    await render();
    await press('편집 권한 요청');
    await press('수락');

    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledWith({
      type: 'success',
      text1: '현우님을 편집자로 추가했어요',
    });
  });

  it('거절은 다시 묻지 않고 바로 처리한다', async () => {
    await render();
    await press('일정 초대');
    await press('거절');

    expect(rejectInvitation).toHaveBeenCalledWith(1);
    expect(mockShowAlert).not.toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledWith({
      type: 'success',
      text1: '초대를 거절했어요',
    });
  });

  it('친구 요청은 친구 쪽으로 보내고 마지막 요청이면 빈 안내를 보인다', async () => {
    (getPendingInvitations as jest.Mock).mockResolvedValue([]);
    await render();
    await press('친구 요청');
    (fetchFriendRequests as jest.Mock).mockResolvedValue(friends());
    await press('수락');

    expect(respondFriendRequest).toHaveBeenCalledWith(1, true);
    expect(acceptInvitation).not.toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledWith({
      type: 'success',
      text1: '민준님과 친구가 됐어요',
    });
    expect(texts()).toContain('새로운 알림이 없어요');
  });

  it('처리하는 동안에는 두 버튼을 잠가 한 번만 보낸다', async () => {
    let finish!: () => void;
    (acceptInvitation as jest.Mock).mockReturnValue(
      new Promise<void>(resolve => {
        finish = resolve;
      }),
    );
    await render();
    await press('편집 권한 요청');
    await press('수락');
    expect(buttons('수락')[0].props.disabled).toBe(true);
    expect(buttons('거절')[0].props.disabled).toBe(true);
    await press('거절');
    expect(rejectInvitation).not.toHaveBeenCalled();

    finish();
    await flush();
    expect(dialogOpen()).toBe(false);
  });

  it('처리하는 사이 다른 요청을 열었으면 그 창은 닫지 않는다', async () => {
    let finish!: () => void;
    (rejectInvitation as jest.Mock).mockReturnValue(
      new Promise<void>(resolve => {
        finish = resolve;
      }),
    );
    await render();
    await press('일정 초대');
    await press('거절');
    await press('친구 요청');
    finish();
    await flush();
    expect(dialogOpen()).toBe(true);
    expect(texts()).toContain('친구 요청을 수락할까요?');
  });

  it('인터넷 문제로 실패하면 다시 시도할 수 있다', async () => {
    (acceptInvitation as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await render();
    await press('편집 권한 요청');
    await press('수락');

    const alert = mockShowAlert.mock.calls[0][0];
    expect(alert.title).toBe('요청을 수락하지 못했어요');
    expect(texts()).toContain('편집 권한 요청');
    await act(async () => alert.buttons[1].onPress());
    await flush();
    expect(acceptInvitation).toHaveBeenCalledTimes(2);
    expect(texts()).not.toContain('편집 권한 요청');
  });

  it.each(['plan', 'friend'])(
    '다른 기기에서 처리한 %s 요청은 목록에서 빼고 알린다',
    async kind => {
      await render();
      if (kind === 'plan') {
        (acceptInvitation as jest.Mock).mockRejectedValue({
          response: { data: { code: 'COLLAB_005' } },
        });
        await press('일정 초대');
      } else {
        (respondFriendRequest as jest.Mock).mockRejectedValue({
          response: { status: 409, data: {} },
        });
        (fetchFriendRequests as jest.Mock).mockResolvedValue(friends());
        await press('친구 요청');
      }
      await press('수락');

      expect(Toast.show).toHaveBeenCalledWith({
        type: 'info',
        text1: '이미 처리된 요청이에요',
      });
      expect(mockShowAlert).not.toHaveBeenCalled();
      expect(texts()).not.toContain(kind === 'plan' ? '일정 초대' : '친구 요청');
    },
  );

  it('한쪽만 못 받으면 받은 쪽은 보이고 못 받은 쪽을 알린다', async () => {
    (fetchFriendRequests as jest.Mock).mockRejectedValue(new Error('offline'));
    await render();
    expect(texts()).toContain('일정 초대');
    expect(texts()).toContain('친구 요청을 불러오지 못했어요');
    expect(texts()).not.toContain('새로운 알림이 없어요');

    (fetchFriendRequests as jest.Mock).mockResolvedValue(friends(FRIEND));
    await press('다시 시도');
    expect(texts()).toContain('민준님이 친구 요청을 보냈어요.');
  });

  it('둘 다 못 받으면 알림이 없다고 하지 않는다', async () => {
    (getPendingInvitations as jest.Mock).mockRejectedValue(new Error('offline'));
    (fetchFriendRequests as jest.Mock).mockRejectedValue(new Error('offline'));
    await render();
    expect(texts()).toContain('알림을 불러오지 못했어요');
    expect(texts()).not.toContain('새로운 알림이 없어요');
  });
});
