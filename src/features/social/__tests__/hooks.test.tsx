import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from '@tanstack/react-query';
import * as api from '../api';
import { useFriendRelation, useSendFriendRequest } from '../hooks';

jest.mock('../api');
const mocked = api as jest.Mocked<typeof api>;

const user = (userId: string) => ({
  userId,
  nickname: userId,
  profileImageUrl: null,
  avatarHash: null,
});
const page = <T,>(items: T[]) => ({ items, totalElements: items.length });
// 상태 알림은 타이머로 늦게 오므로, 정해진 시간이 아니라 조건이 맞을 때까지 기다린다.
const waitUntil = async (done: () => boolean) => {
  for (let i = 0; i < 200 && !done(); i += 1) {
    await act(async () => {
      await new Promise<void>(resolve => setTimeout(() => resolve(), 5));
    });
  }
};

let result: ReturnType<typeof useFriendRelation>;
let send: ReturnType<typeof useSendFriendRequest>;
const Probe = ({ userId }: { userId: string }) => {
  result = useFriendRelation(userId);
  send = useSendFriendRequest();
  return null;
};

let tree: renderer.ReactTestRenderer;
let client: QueryClient;
const mount = async (userId: string) => {
  client = new QueryClient({
    // 앱처럼 받은 목록을 한동안 그대로 쓰는 설정에서도 확인한다.
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
        staleTime: Infinity,
        refetchOnWindowFocus: false,
      },
    },
  });
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <Probe userId={userId} />
      </QueryClientProvider>,
    );
  });
  await waitUntil(() => !result.isLoading);
};

beforeEach(() => {
  mocked.fetchFriends.mockResolvedValue(page([user('friend')]));
  mocked.fetchFriendRequests.mockResolvedValue(
    page([{ id: 7, requester: user('asker'), createdAt: '' }]),
  );
  mocked.fetchSentFriendRequests.mockResolvedValue([
    { id: 1, requesterId: 'me', addresseeId: 'waiting', status: 'PENDING' },
    { id: 2, requesterId: 'me', addresseeId: 'refused', status: 'REJECTED' },
  ]);
});
afterEach(() => {
  act(() => tree.unmount());
  client.clear();
});

it.each([
  ['friend', 'friend', undefined],
  ['asker', 'received', 7],
  ['waiting', 'sent', undefined],
  ['refused', 'none', undefined],
])('%s와의 관계는 %s', async (userId, relation, requestId) => {
  await mount(userId);
  expect(result).toEqual({ relation, requestId, isLoading: false });
});

it('보낸 요청 목록을 못 받아도 방금 보낸 요청은 요청함으로 본다', async () => {
  mocked.fetchSentFriendRequests.mockRejectedValue(new Error('404'));
  mocked.sendFriendRequest.mockResolvedValue({ id: 3, status: 'PENDING' });
  await mount('new');
  expect(result.relation).toBe('none');

  await act(async () => {
    await send.mutateAsync('new');
  });
  await waitUntil(() => result.relation === 'sent');
  expect(result.relation).toBe('sent');
});

describe('상대가 내 요청을 수락한 뒤', () => {
  const accept = () => {
    mocked.fetchFriends.mockResolvedValue(page([user('waiting')]));
    mocked.fetchSentFriendRequests.mockResolvedValue([]);
  };

  it('화면을 다시 열면 친구로 보인다', async () => {
    await mount('waiting');
    expect(result.relation).toBe('sent');
    accept();

    act(() => tree.unmount());
    act(() => {
      tree = renderer.create(
        <QueryClientProvider client={client}>
          <Probe userId="waiting" />
        </QueryClientProvider>,
      );
    });
    await waitUntil(() => result.relation === 'friend');

    expect(result.relation).toBe('friend');
  });

  it('앱으로 돌아오면 친구로 보인다', async () => {
    await mount('waiting');
    accept();

    act(() => focusManager.setFocused(false));
    act(() => focusManager.setFocused(true));
    await waitUntil(() => result.relation === 'friend');
    focusManager.setFocused(undefined);

    expect(result.relation).toBe('friend');
  });
});
