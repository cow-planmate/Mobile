import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { USER_PROFILE_QUERY_KEY } from '../../../../hooks/useUserProfile';
import { useCreatedPlan } from '../useCreatedPlan';

let mockUser: object | null = { nickname: '민' };
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (select: (state: { user: object | null }) => unknown) =>
    select({ user: mockUser }),
}));

describe('useCreatedPlan', () => {
  const navigate = jest.fn();
  let focus: () => void;
  const navigation = {
    navigate,
    addListener: (_event: 'focus', callback: () => void) => {
      focus = callback;
      return () => {};
    },
  };
  let client: QueryClient;
  let tree: ReactTestRenderer;
  let result: ReturnType<typeof useCreatedPlan>;
  const Probe = () => {
    result = useCreatedPlan(navigation);
    return null;
  };
  const element = () => (
    <QueryClientProvider client={client}>
      <Probe />
    </QueryClientProvider>
  );
  const setPlans = (myPlans: object[]) =>
    client.setQueryData(USER_PROFILE_QUERY_KEY, { myPlans });

  beforeEach(() => {
    mockUser = { nickname: '민' };
    navigate.mockClear();
    client = new QueryClient();
    act(() => {
      tree = create(element());
    });
    act(() =>
      result.rememberCreatedPlan({
        planId: 'p1',
        destination: '제주',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
      }),
    );
  });
  afterEach(() => {
    act(() => tree.unmount());
    client.clear();
  });

  it('방금 만든 일정을 보여 주고 누르면 연다', () => {
    expect(result.createdPlan?.dateText).toBe('12.20(일) ~ 12.22(화)');
    result.createdPlan?.onOpen();
    expect(navigate).toHaveBeenCalledWith('ItineraryView', {
      planId: 'p1',
      tripName: '제주',
    });
    act(() => result.createdPlan?.onClose());
    expect(result.createdPlan).toBeNull();
  });

  it('돌아왔을 때 바뀐 이름과 기간을 따르고, 지운 일정이면 사라진다', () => {
    act(() => focus());
    expect(result.createdPlan).not.toBeNull();

    setPlans([
      {
        planId: 'p1',
        planName: '가족 여행',
        startDate: '2026.12.21',
        endDate: '2026.12.21',
      },
    ]);
    act(() => focus());
    expect(result.createdPlan?.dateText).toBe('12.21(월)');
    result.createdPlan?.onOpen();
    expect(navigate).toHaveBeenLastCalledWith('ItineraryView', {
      planId: 'p1',
      tripName: '가족 여행',
    });

    setPlans([]);
    act(() => focus());
    expect(result.createdPlan).toBeNull();
  });

  it('로그아웃하면 사라진다', () => {
    mockUser = null;
    act(() => tree.update(element()));
    expect(result.createdPlan).toBeNull();
  });
});
