import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import EditRequestPrompt from '../EditRequestPrompt';
import { acceptInvitation, getPendingInvitations } from '../../../../api/trips';
import { PENDING_INVITATIONS_QUERY_KEY } from '../../../../hooks/usePendingInvitations';

jest.mock('../../../../api/trips', () => ({
  getPendingInvitations: jest.fn(),
  acceptInvitation: jest.fn(() => Promise.resolve()),
  rejectInvitation: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../../social/api', () => ({
  fetchFriendRequests: jest.fn(),
  respondFriendRequest: jest.fn(),
}));
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: { show: jest.fn(), hide: jest.fn() },
}));
const mockDialog = jest.fn();
jest.mock('../RequestDialog', () => (props: any) => {
  mockDialog(props);
  return null;
});

const request = (requestId: number, planId = 'P1', type = 'REQUEST') => ({
  requestId,
  senderNickname: '현우',
  planId,
  planName: '제주도',
  type,
});
const show = Toast.show as jest.Mock;
let queryClient: QueryClient;
let tree: renderer.ReactTestRenderer;

const flush = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 20));
  });
const receive = async (...requests: unknown[]) => {
  (getPendingInvitations as jest.Mock).mockResolvedValue(requests);
  await act(async () => {
    await queryClient.invalidateQueries({
      queryKey: PENDING_INVITATIONS_QUERY_KEY,
    });
  });
  await flush();
};

beforeEach(async () => {
  jest.clearAllMocks();
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  (getPendingInvitations as jest.Mock).mockResolvedValue([request(1)]);
  await act(async () => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        <EditRequestPrompt planId="p1" />
      </QueryClientProvider>,
    );
  });
  await flush();
});
afterEach(() => {
  act(() => tree.unmount());
  queryClient.clear();
});

describe('EditRequestPrompt', () => {
  it('편집하는 동안 새로 온 요청만 알리고, 보기를 누르면 그 자리에서 답한다', async () => {
    expect(show).not.toHaveBeenCalled();

    await receive(request(1), request(2));
    expect(show).toHaveBeenCalledTimes(1);
    expect(show.mock.calls[0][0].text1).toBe('편집 권한 요청이 왔어요');

    act(() => show.mock.calls[0][0].onPress());
    expect(mockDialog.mock.lastCall[0]).toMatchObject({
      visible: true,
      item: { id: 2, nickname: '현우' },
    });

    await act(async () => mockDialog.mock.lastCall[0].onRespond(true));
    await flush();
    expect(acceptInvitation).toHaveBeenCalledWith(2);
    expect(mockDialog.mock.lastCall[0].visible).toBe(false);
    expect(show.mock.lastCall[0].text1).toBe('현우님을 편집자로 추가했어요');
  });

  it('다른 일정의 요청과 초대는 알리지 않는다', async () => {
    await receive(request(1), request(2, 'P2'), request(3, 'P1', 'INVITE'));
    expect(show).not.toHaveBeenCalled();
  });
});
