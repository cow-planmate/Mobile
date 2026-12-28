import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  QueryClient,
  QueryClientProvider,
  onlineManager,
  useQuery,
} from '@tanstack/react-query';
import { FAIL_WHEN_OFFLINE } from '../queryOptions';

it('인터넷이 없으면 멈추지 않고 실패로 끝나고, 다시 연결되면 저절로 받는다', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const queryFn = jest
    .fn()
    .mockRejectedValueOnce(new Error('Network Error'))
    .mockResolvedValue(['여행기']);
  let result: any;
  const Probe = () => {
    result = useQuery({ ...FAIL_WHEN_OFFLINE, queryKey: ['list'], queryFn });
    return null;
  };
  const settle = () =>
    act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

  onlineManager.setOnline(false);
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  await settle();
  expect(result.isError).toBe(true);
  expect(result.isPaused).toBe(false);

  act(() => onlineManager.setOnline(true));
  await settle();
  expect(result.data).toEqual(['여행기']);
  act(() => tree.unmount());
  client.clear();
});
