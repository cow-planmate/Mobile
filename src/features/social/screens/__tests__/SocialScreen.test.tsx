import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TextInput } from 'react-native';
import Toast from 'react-native-toast-message';
import { roomTime } from '../../utils/chatTime';
import SocialScreen from '../SocialScreen';

jest.useFakeTimers();

const ok = (items: unknown[]) => ({ data: { items }, isError: false });
const failed = () => ({
  data: undefined,
  isError: true,
  error: new Error('Network Error'),
  refetch: jest.fn(),
});
const user = (userId: string, nickname: string) => ({
  userId,
  nickname,
  profileImageUrl: null,
  avatarHash: null,
});

let mockQueries: Record<string, any>;
const mockSend = jest.fn();

let mockParams: { tab?: 'friends' | 'chats' } | undefined;
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({ params: mockParams }),
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: { userId: 'me' } }),
}));
jest.mock('../../../../components/modals/PopupModal', () => () => null);
jest.mock('../../../community/components/PublicProfileModal', () => () => null);
jest.mock('../../../community/components/UserAvatar', () => () => null);
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn() },
}));
jest.mock('../../hooks', () => {
  const mutation = () => ({ isPending: false, mutateAsync: jest.fn() });
  return {
    useFriends: () => mockQueries.friends,
    useFriendRequests: () => mockQueries.requests,
    useSentFriendRequestIds: () => mockQueries.sent,
    useChatRooms: () => mockQueries.rooms,
    useUserSearch: (q: string) => (q ? mockQueries.search : {}),
    useSendFriendRequest: () => ({ isPending: false, mutateAsync: mockSend }),
    useRespondFriendRequest: mutation,
    useRemoveFriend: mutation,
  };
});

let tree: renderer.ReactTestRenderer;
const render = () => {
  act(() => {
    tree = renderer.create(<SocialScreen />);
  });
};
const texts = () =>
  tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));
const pressable = (label: string) =>
  tree.root.findAll(
    node => node.props.accessibilityLabel === label && !!node.props.onPress,
  )[0];
const type = (value: string) => {
  act(() => tree.root.findByType(TextInput).props.onChangeText(value));
  act(() => {
    jest.advanceTimersByTime(300);
  });
};

describe('SocialScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = undefined;
    mockQueries = {
      friends: ok([user('u1', '지수')]),
      requests: ok([]),
      sent: { data: [] },
      rooms: ok([]),
      search: ok([user('u1', '지수'), user('u2', '지호'), user('u3', '지안')]),
    };
  });
  afterEach(() => act(() => tree.unmount()));

  it('친구 목록을 못 받으면 친구가 없다고 하지 않고 다시 받게 한다', () => {
    mockQueries.friends = failed();
    render();

    expect(texts()).toContain('친구 목록을 불러오지 못했어요');
    expect(texts()).not.toContain('아직 친구가 없어요');
    act(() => pressable('다시 시도').props.onPress());
    expect(mockQueries.friends.refetch).toHaveBeenCalledTimes(1);
  });

  it('불러오는 동안에는 빈 화면 문구를 보이지 않는다', () => {
    mockQueries.friends = { data: undefined, isError: false };
    mockQueries.rooms = { data: undefined, isError: false };
    render();
    expect(texts()).not.toContain('아직 친구가 없어요');

    act(() => pressable('쪽지함').props.onPress());
    expect(texts()).not.toContain('주고받은 쪽지가 없어요');
  });

  it('쪽지함이 비었거나 못 받았으면 카드 없이 안내만 보인다', () => {
    mockQueries.rooms = { data: [] };
    render();
    act(() => pressable('쪽지함').props.onPress());
    expect(texts()).toContain('주고받은 쪽지가 없어요');
    act(() => tree.unmount());

    const refetch = jest.fn();
    mockQueries.rooms = { isError: true, error: new Error('x'), refetch };
    render();
    act(() => pressable('쪽지함').props.onPress());
    expect(texts()).toContain('쪽지함을 불러오지 못했어요');
    act(() => pressable('다시 시도').props.onPress());
    expect(refetch).toHaveBeenCalled();
  });

  it('쪽지 푸시로 들어오면 쪽지함을 열고, 보던 중이어도 옮겨 준다', () => {
    mockParams = { tab: 'chats' };
    render();
    expect(texts()).toContain('주고받은 쪽지가 없어요');

    mockParams = { tab: 'friends' };
    act(() => tree.update(<SocialScreen />));
    expect(texts()).toContain('내 친구 1');
  });

  it('찾는 동안 내 친구를 숨기고 지우면 되돌린다', () => {
    render();
    type('지');
    expect(texts()).toContain('검색 결과');
    expect(texts()).not.toContain('내 친구 1');

    act(() => pressable('검색어 지우기').props.onPress());
    expect(texts()).toContain('내 친구 1');
  });

  it('이미 보낸 사람은 요청함으로 보이고 새로 보내면 토스트로 알린다', async () => {
    mockQueries.sent = { data: ['u2'] };
    mockSend.mockResolvedValue({ status: 'PENDING' });
    render();
    type('지');
    const count = (label: string) => texts().filter(t => t === label).length;
    expect(count('요청함')).toBe(1);
    expect(count('친구 요청')).toBe(1);

    const chip = tree.root.findAll(
      node =>
        !!node.props.onPress &&
        node.props.accessibilityRole === 'button' &&
        node.findAllByType(Text).some(t => t.props.children === '친구 요청'),
    );
    await act(async () => chip[chip.length - 1].props.onPress());

    expect(mockSend).toHaveBeenCalledWith('u3');
    expect(Toast.show).toHaveBeenCalledWith({
      type: 'success',
      text1: '친구 요청을 보냈어요',
    });
  });

  it('안 읽은 쪽지 수를 탭과 줄에서 읽어 준다', () => {
    mockQueries.rooms = ok([
      {
        roomId: 1,
        partner: user('u1', '지수'),
        lastMessage: null,
        lastMessageAt: '2026-12-18T10:00:00',
        unreadCount: 2,
      },
    ]);
    render();
    act(() => pressable('쪽지함, 안 읽은 쪽지 2개').props.onPress());

    expect(
      pressable(
        `지수님과의 쪽지, 안 읽은 쪽지 2개, 삭제된 쪽지예요, ${roomTime(
          '2026-12-18T10:00:00',
        )}`,
      ),
    ).toBeTruthy();
    expect(texts()).toContain('삭제된 쪽지예요');
  });
});
