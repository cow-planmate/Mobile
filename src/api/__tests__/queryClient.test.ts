import { AppState } from 'react-native';
import {
  MutationObserver,
  QueryObserver,
  onlineManager,
} from '@tanstack/react-query';
import { queryClient } from '../queryClient';

const appStateListeners = (AppState.addEventListener as jest.Mock).mock.calls
  .filter(([type]) => type === 'change')
  .map(([, listener]) => listener as (state: string) => void);

const retry = queryClient.getDefaultOptions().queries?.retry as (
  failureCount: number,
  error: unknown,
) => boolean;

const axiosError = (status?: number) => ({
  isAxiosError: true,
  response: status === undefined ? undefined : { status },
});

describe('queryClient retry', () => {
  it.each([400, 401, 403, 404])('%s 응답은 재시도하지 않는다', status => {
    expect(retry(0, axiosError(status))).toBe(false);
  });

  it.each([408, 429, 500, 503])('%s 응답은 한 번 재시도한다', status => {
    expect(retry(0, axiosError(status))).toBe(true);
    expect(retry(1, axiosError(status))).toBe(false);
  });

  it('응답이 없는 네트워크 오류는 한 번 재시도한다', () => {
    expect(retry(0, axiosError())).toBe(true);
  });

  it('Axios 오류가 아닌 실행 오류는 재시도하지 않는다', () => {
    expect(retry(0, new Error('invalid response'))).toBe(false);
  });
});

it('앱에 돌아오면 새로 받기로 한 것만 다시 받는다', async () => {
  const changeAppState = (state: string) =>
    appStateListeners.forEach(listener => listener(state));
  const friends = jest.fn().mockResolvedValue([]);
  const profile = jest.fn().mockResolvedValue({});
  queryClient.mount();
  const stopFriends = new QueryObserver(queryClient, {
    queryKey: ['friends'],
    queryFn: friends,
    refetchOnWindowFocus: 'always',
  }).subscribe(() => {});
  const stopProfile = new QueryObserver(queryClient, {
    queryKey: ['profile'],
    queryFn: profile,
  }).subscribe(() => {});
  await new Promise(resolve => setImmediate(resolve));

  changeAppState('background');
  expect(friends).toHaveBeenCalledTimes(1);
  changeAppState('active');
  await new Promise(resolve => setImmediate(resolve));
  expect(friends).toHaveBeenCalledTimes(2);
  expect(profile).toHaveBeenCalledTimes(1);

  stopFriends();
  stopProfile();
  queryClient.unmount();
  queryClient.clear();
});

it('인터넷이 없을 때 보낸 것은 바로 실패하고, 연결돼도 뒤늦게 보내지 않는다', async () => {
  const mutationFn = jest.fn().mockRejectedValue(new Error('Network Error'));
  onlineManager.setOnline(false);
  const observer = new MutationObserver<void, Error, void>(queryClient, {
    mutationFn,
  });
  await expect(observer.mutate()).rejects.toThrow('Network Error');

  onlineManager.setOnline(true);
  await queryClient.resumePausedMutations();
  expect(mutationFn).toHaveBeenCalledTimes(1);
  queryClient.clear();
});
