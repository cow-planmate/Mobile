import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import Toast from 'react-native-toast-message';
import PublicProfileModal from '../PublicProfileModal';

const mockQuery = jest.fn();
jest.mock('@tanstack/react-query', () => ({ useQuery: () => mockQuery() }));
jest.mock(
  '../../../../components/common/PopupModal',
  () =>
    ({ children, footer }: any) =>
      [children, footer],
);
jest.mock('../UserAvatar', () => () => null);
jest.mock('../../../../api/user', () => ({ fetchPublicProfile: jest.fn() }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
let mockMyUserId: string | null;
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ user: mockMyUserId ? { userId: mockMyUserId } : null }),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
const mockSendRequest = jest.fn(() => Promise.resolve({ status: 'PENDING' }));
const mockRespond = jest.fn(() => Promise.resolve());
let mockRelation: Record<string, unknown>;
jest.mock('../../../social/hooks', () => ({
  useFriendRelation: () => mockRelation,
  useSendFriendRequest: () => ({
    mutateAsync: mockSendRequest,
    isPending: false,
  }),
  useRespondFriendRequest: () => ({
    mutateAsync: mockRespond,
    isPending: false,
  }),
}));

const PROFILE = {
  nickname: '상대',
  profileImageUrl: null,
  myPlanCount: 0,
  editablePlanCount: 0,
  preferredThemes: [],
};

let tree: renderer.ReactTestRenderer;
const render = (
  props: Partial<React.ComponentProps<typeof PublicProfileModal>> = {},
) => {
  act(() => {
    tree = renderer.create(
      <PublicProfileModal
        visible
        userId="other"
        fallbackName="상대"
        onClose={jest.fn()}
        {...props}
      />,
    );
  });
};
const texts = () =>
  tree.root.findAllByType(Text).map(node => node.props.children);
const buttons = () =>
  tree.root
    .findAllByType(TouchableOpacity)
    .map(node => node.props.accessibilityLabel);
const press = (label: string) =>
  act(async () =>
    tree.root
      .findAllByType(TouchableOpacity)
      .find(node => node.props.accessibilityLabel === label)!
      .props.onPress(),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockMyUserId = 'me';
  mockRelation = { relation: 'none', isLoading: false };
  mockQuery.mockReturnValue({ isError: false, data: PROFILE });
});
afterEach(() => act(() => tree.unmount()));

it.each([
  [503, undefined, ['다시 시도'], '프로필을 불러오지 못했어요'],
  [403, 'USER_002', ['쪽지 보내기', '친구 요청'], '비공개 프로필이에요'],
  [404, 'USER_001', [], '프로필을 찾을 수 없어요'],
])(
  'HTTP %s %s이면 할 수 있는 동작만 보인다',
  async (status, code, labels, message) => {
    const refetch = jest.fn();
    mockQuery.mockReturnValue({
      isError: true,
      error: { response: { status, data: { code } } },
      refetch,
    });
    render();
    expect(texts()).toContain(message);
    expect(buttons()).toEqual(labels);
    if (status === 503) {
      await press('다시 시도');
      expect(refetch).toHaveBeenCalledTimes(1);
    }
  },
);

it.each([
  ['none', false, ['쪽지 보내기', '친구 요청'], undefined],
  ['sent', false, ['쪽지 보내기'], '친구 요청함'],
  ['friend', false, ['쪽지 보내기'], '친구'],
  ['received', false, ['거절', '수락'], '나에게 친구 요청을 보냈어요'],
  ['none', true, ['친구 요청'], undefined],
  ['friend', true, [], '친구'],
])(
  '관계가 %s이고 대화에서 열었는지가 %s일 때의 버튼',
  (relation, fromChat, labels, text) => {
    mockRelation = { relation, requestId: 7, isLoading: false };
    render({ fromChat: fromChat as boolean });
    expect(buttons()).toEqual(labels);
    if (text) expect(texts()).toContain(text);
  },
);

it('친구 요청을 보내고 토스트로 알리고, 쪽지는 창을 닫고 연다', async () => {
  const onClose = jest.fn();
  render({ onClose });
  await press('친구 요청');
  expect(mockSendRequest).toHaveBeenCalledWith('other');
  expect(Toast.show).toHaveBeenCalledWith({
    type: 'success',
    text1: '친구 요청을 보냈어요',
  });

  await press('쪽지 보내기');
  expect(onClose).toHaveBeenCalled();
  expect(mockNavigate).toHaveBeenCalledWith(
    'Chat',
    expect.objectContaining({ userId: 'other', nickname: '상대' }),
  );
});

it('받은 요청을 바로 수락한다', async () => {
  mockRelation = { relation: 'received', requestId: 7, isLoading: false };
  render();
  await press('수락');
  expect(mockRespond).toHaveBeenCalledWith({ id: 7, accept: true });
});

it('관계를 아직 모르거나, 내 프로필이거나, 로그인 전이면 버튼이 없다', () => {
  mockRelation = { relation: 'none', isLoading: true };
  render();
  expect(buttons()).toEqual([]);
  act(() => tree.unmount());

  mockRelation = { relation: 'none', isLoading: false };
  render({ userId: 'me' });
  expect(buttons()).toEqual([]);
  act(() => tree.unmount());

  mockMyUserId = null;
  render();
  expect(buttons()).toEqual([]);
  expect(texts()).toContain('만든 일정');
});
