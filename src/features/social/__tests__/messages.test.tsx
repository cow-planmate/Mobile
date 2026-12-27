import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as api from '../api';
import { useLoadOlderMessages, useMessages } from '../hooks';

jest.mock('../api');
const mocked = api as jest.Mocked<typeof api>;

/** from 부터 to 까지 최신순으로 이어지는 쪽지 묶음 */
const page = (from: number, to: number, hasMore: boolean) => ({
  messages: Array.from({ length: from - to + 1 }, (_, index) => ({
    id: from - index,
    roomId: 7,
    senderId: 'me',
    content: '',
    createdAt: '',
    deleted: false,
  })),
  hasMore,
});

let messages: ReturnType<typeof useMessages>;
let older: ReturnType<typeof useLoadOlderMessages>;
const Probe = () => {
  messages = useMessages(7);
  older = useLoadOlderMessages(7);
  return null;
};
const ids = () => messages.data?.messages.map(message => message.id);
const waitUntil = async (done: () => boolean) => {
  for (let i = 0; i < 200 && !done(); i += 1) {
    await act(async () => {
      await new Promise<void>(resolve => setTimeout(() => resolve(), 5));
    });
  }
};

let tree: renderer.ReactTestRenderer;
let client: QueryClient;
beforeEach(async () => {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  mocked.fetchMessages.mockResolvedValue(page(9, 7, true));
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  await waitUntil(() => !!messages.data);
  mocked.fetchMessages.mockResolvedValue(page(6, 4, true));
  await act(async () => {
    await older.mutateAsync(7);
  });
  await waitUntil(() => ids()?.length === 6);
});
afterEach(() => {
  act(() => tree.unmount());
  client.clear();
});

const refetchWith = async (next: ReturnType<typeof page>) => {
  mocked.fetchMessages.mockResolvedValue(next);
  await act(async () => {
    await messages.refetch();
  });
  await waitUntil(() => ids()?.[0] === next.messages[0].id);
};

it('지난 쪽지를 뒤에 이어 붙인다', () => {
  expect(mocked.fetchMessages).toHaveBeenLastCalledWith(7, 7);
  expect(ids()).toEqual([9, 8, 7, 6, 5, 4]);
});

it('새 쪽지를 받아도 불러 둔 지난 쪽지를 겹치지 않게 남긴다', async () => {
  await refetchWith(page(10, 8, true));
  expect(ids()).toEqual([10, 9, 8, 7, 6, 5, 4]);
  expect(messages.data?.hasMore).toBe(true);
});

it('사이가 비면 최근 묶음부터 다시 쌓는다', async () => {
  await refetchWith(page(20, 18, true));
  expect(ids()).toEqual([20, 19, 18]);
});

it('기다리는 동안 목록이 바뀌었으면 늦게 온 지난 쪽지를 버린다', async () => {
  mocked.fetchMessages.mockResolvedValue(page(3, 1, false));
  await act(async () => {
    await older.mutateAsync(7);
  });
  expect(ids()).toEqual([9, 8, 7, 6, 5, 4]);
});
