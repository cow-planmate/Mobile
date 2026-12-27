import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { FlatList, Text, TextInput, TouchableOpacity } from 'react-native';
import ChatScreen from '../ChatScreen';
import { openChatRoom } from '../../api';

const mockUseMessages = jest.fn();
const mockShowAlert = jest.fn();
const mockSend = jest.fn();
const mockLoadOlder = jest.fn();
let mockOlder = { isPending: false, isError: false };

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn() }),
  useRoute: () => ({ params: { userId: 'friend', nickname: '민지' } }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('../../../../hooks/useScreenInsets', () => ({
  useScreenInsets: () => ({}),
}));
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ user: { userId: 'me' } }),
}));
jest.mock('../../../../components/common/BackTopBar', () => () => null);
jest.mock('../../../community/components/PublicProfileModal', () => () => null);
jest.mock('../../api', () => ({
  openChatRoom: jest.fn(),
  markRoomRead: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../hooks', () => ({
  useMessages: (roomId?: number) => mockUseMessages(roomId),
  useLoadOlderMessages: () => ({ ...mockOlder, mutate: mockLoadOlder }),
  useSendMessage: () => ({ isPending: false, mutateAsync: mockSend }),
}));

const mockOpenChatRoom = openChatRoom as jest.Mock;

const render = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<ChatScreen />);
  });
  return tree;
};
const textsOf = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => node.props.children);
const pressRetry = (tree: renderer.ReactTestRenderer) =>
  act(async () =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === '다시 시도')!
      .props.onPress(),
  );

describe('ChatScreen 상태 화면', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOlder = { isPending: false, isError: false };
    mockUseMessages.mockReturnValue({ data: undefined, error: null });
  });

  it('방을 못 열면 화면 안에서 알리고 다시 연다', async () => {
    mockOpenChatRoom
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ roomId: 7 });
    const tree = await render();

    expect(textsOf(tree)).toContain('쪽지를 불러오지 못했어요');
    await pressRetry(tree);

    expect(mockOpenChatRoom).toHaveBeenCalledTimes(2);
    expect(mockUseMessages).toHaveBeenLastCalledWith(7);
    expect(textsOf(tree)).not.toContain('쪽지를 불러오지 못했어요');
    act(() => tree.unmount());
  });

  it('쪽지 목록만 못 받으면 목록을 다시 받는다', async () => {
    const refetch = jest.fn();
    mockOpenChatRoom.mockResolvedValue({ roomId: 7 });
    mockUseMessages.mockReturnValue({
      data: undefined,
      error: new Error('Network Error'),
      isFetching: false,
      refetch,
    });
    const tree = await render();
    await pressRetry(tree);

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(mockOpenChatRoom).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('주고받은 쪽지가 없으면 첫 쪽지를 권한다', async () => {
    mockOpenChatRoom.mockResolvedValue({ roomId: 7 });
    mockUseMessages.mockReturnValue({ data: { messages: [] }, error: null });
    const tree = await render();

    expect(textsOf(tree)).toContain('아직 주고받은 쪽지가 없어요');
    expect(textsOf(tree)).toContain('민지님에게 첫 쪽지를 보내 보세요.');
    act(() => tree.unmount());
  });

  it('쪽지를 못 보내면 같은 내용을 다시 보낼 수 있다', async () => {
    mockOpenChatRoom.mockResolvedValue({ roomId: 7 });
    mockUseMessages.mockReturnValue({ data: { messages: [] }, error: null });
    mockSend
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({});
    const tree = await render();
    act(() => tree.root.findByType(TextInput).props.onChangeText('고마워요'));
    await act(async () =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === '보내기')!
        .props.onPress(),
    );

    const { buttons } = mockShowAlert.mock.calls[0][0];
    expect(buttons.map((button: any) => button.text)).toEqual([
      '닫기',
      '다시 시도',
    ]);
    await act(async () => buttons[1].onPress());
    expect(mockSend).toHaveBeenNthCalledWith(2, '고마워요');
    expect(tree.root.findByType(TextInput).props.value).toBe('');
    act(() => tree.unmount());
  });

  it('날이 바뀌는 곳에만 날짜 줄을 넣는다', async () => {
    const message = (id: number, createdAt: string) => ({
      id,
      roomId: 7,
      senderId: 'me',
      content: `쪽지 ${id}`,
      createdAt,
      deleted: false,
    });
    mockOpenChatRoom.mockResolvedValue({ roomId: 7 });
    mockUseMessages.mockReturnValue({
      data: {
        messages: [
          message(3, '2025-12-19T09:00:00'),
          message(2, '2025-12-18T10:15:00'),
          message(1, '2025-12-18T10:12:00'),
        ],
      },
      error: null,
    });
    const tree = await render();
    const days = textsOf(tree).filter(text => /요일$/.test(String(text)));

    expect(days).toEqual([
      '2025년 12월 19일 금요일',
      '2025년 12월 18일 목요일',
    ]);
    act(() => tree.unmount());
  });

  describe('지난 쪽지', () => {
    const page = (hasMore: boolean) => ({
      data: {
        messages: [9, 8].map(id => ({
          id,
          roomId: 7,
          senderId: 'me',
          content: `쪽지 ${id}`,
          createdAt: '2025-12-18T10:12:00',
          deleted: false,
        })),
        hasMore,
      },
      error: null,
    });
    const labelled = (tree: renderer.ReactTestRenderer, label: string) =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(node => node.props.accessibilityLabel === label);
    beforeEach(() => mockOpenChatRoom.mockResolvedValue({ roomId: 7 }));

    it('맨 위에 닿으면 가장 오래된 쪽지 앞을 불러온다', async () => {
      mockUseMessages.mockReturnValue(page(true));
      const tree = await render();
      act(() => tree.root.findByType(FlatList).props.onEndReached());
      expect(mockLoadOlder).toHaveBeenCalledWith(8);
      act(() => tree.unmount());
    });

    it('대화의 처음이면 더 부르지 않는다', async () => {
      mockUseMessages.mockReturnValue(page(false));
      const tree = await render();
      act(() => tree.root.findByType(FlatList).props.onEndReached());
      expect(mockLoadOlder).not.toHaveBeenCalled();
      act(() => tree.unmount());
    });

    it('실패하면 스크롤로는 되풀이하지 않고 다시 시도로 부른다', async () => {
      mockOlder = { isPending: false, isError: true };
      mockUseMessages.mockReturnValue(page(true));
      const tree = await render();
      expect(textsOf(tree)).toContain('이전 쪽지를 불러오지 못했어요');
      expect(tree.root.findByType(FlatList).props.onEndReached).toBeUndefined();
      act(() => labelled(tree, '이전 쪽지 다시 시도')!.props.onPress());
      expect(mockLoadOlder).toHaveBeenCalledWith(8);
      act(() => tree.unmount());
    });

    it('위로 올려 보는 동안에만 내려가기 버튼을 보여 준다', async () => {
      mockUseMessages.mockReturnValue(page(true));
      const tree = await render();
      const scrollTo = (y: number) =>
        act(() =>
          tree.root
            .findByType(FlatList)
            .props.onScroll({
              nativeEvent: {
                contentOffset: { y },
                contentSize: { height: 5000 },
                layoutMeasurement: { height: 600 },
              },
            }),
        );
      expect(labelled(tree, '최근 쪽지로 내려가기')).toBeUndefined();
      scrollTo(2000);
      expect(labelled(tree, '최근 쪽지로 내려가기')).toBeDefined();
      scrollTo(0);
      expect(labelled(tree, '최근 쪽지로 내려가기')).toBeUndefined();
      act(() => tree.unmount());
    });
  });
});
