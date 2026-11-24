import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import { usePlanOwnership } from '../usePlanOwnership';

jest.mock('axios', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

jest.mock('../../utils/apiUrl', () => ({
  resolveApiUrl: (path: string) => path,
}));

const mockedGet = axios.get as jest.Mock;

let latest: ReturnType<typeof usePlanOwnership>;
const Probe = ({ planId }: { planId?: string }) => {
  latest = usePlanOwnership(planId);
  return null;
};

const mount = async (planId?: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <QueryClientProvider client={client}>
        <Probe planId={planId} />
      </QueryClientProvider>,
    );
  });
  // 조회 결과가 훅 상태에 반영될 때까지 기다린다.
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 30));
  });
  return tree;
};

describe('usePlanOwnership', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedGet.mockResolvedValue({
      data: { myPlans: [{ planId: 'P1' }], editablePlans: [{ planId: 'P2' }] },
    });
  });

  it('일정 번호가 없으면 내 정보를 조회하지 않는다', async () => {
    const tree = await mount(undefined);
    expect(mockedGet).not.toHaveBeenCalled();
    expect(latest.canEdit).toBe(false);
    act(() => tree.unmount());
  });

  it('일정 번호가 있으면 내 일정과 편집 가능한 일정으로 권한을 판단한다', async () => {
    const tree = await mount('p1');
    expect(mockedGet).toHaveBeenCalledTimes(1);
    expect(latest.isOwner).toBe(true);
    expect(latest.canEdit).toBe(true);
    act(() => tree.unmount());
  });
});
