import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { useAuthTransitions } from '../useAuthTransitions';
import { useAuthStore } from '../../store/useAuthStore';
import { useLoginPromptStore } from '../../store/useLoginPromptStore';

type RouteState = { routes: { name: string; state?: RouteState }[] };

const mockCalls: string[] = [];
let mockRootState: RouteState = { routes: [{ name: 'MainTabs' }] };
let mockStateListener: (() => void) | null = null;
const mockDispatch = jest.fn((action: unknown) => {
  mockCalls.push(`dispatch:${JSON.stringify(action)}`);
});
const mockReset = jest.fn((_state: unknown) => {
  mockCalls.push('reset');
});
const mockInvalidate = jest.fn(() => {
  mockCalls.push('invalidate');
});

jest.mock('../navigationRef', () => ({
  navigationRef: {
    isReady: () => true,
    getRootState: () => mockRootState,
    dispatch: (action: unknown) => mockDispatch(action),
    reset: (state: unknown) => mockReset(state),
    addListener: (_event: string, listener: () => void) => {
      mockStateListener = listener;
      return () => {
        mockStateListener = null;
      };
    },
  },
}));

jest.mock('@react-navigation/native', () => ({
  StackActions: { pop: (count: number) => ({ type: 'POP', count }) },
}));

jest.mock('../../api/queryClient', () => ({
  queryClient: { invalidateQueries: () => mockInvalidate() },
}));

jest.mock('../../store/useAuthStore', () => {
  const { create } = require('zustand');
  return { useAuthStore: create(() => ({ user: null })) };
});

const Probe = () => {
  useAuthTransitions();
  return null;
};

const setUser = (user: { userId: string } | null) =>
  act(() => {
    useAuthStore.setState({ user } as never);
  });

describe('useAuthTransitions', () => {
  let tree: renderer.ReactTestRenderer;

  beforeEach(() => {
    mockCalls.length = 0;
    jest.clearAllMocks();
    mockRootState = { routes: [{ name: 'MainTabs' }] };
    useAuthStore.setState({ user: null } as never);
    useLoginPromptStore.getState().dismiss();
    act(() => {
      tree = renderer.create(<Probe />);
    });
  });

  afterEach(() => act(() => tree.unmount()));

  it('로그인하면 비회원 때 받은 데이터를 새로 받고, 인증 화면을 닫은 뒤에 대기 행동을 실행한다', () => {
    const action = jest.fn(() => {
      mockCalls.push('action');
    });
    mockRootState = { routes: [{ name: 'MainTabs' }, { name: 'Login' }] };
    useLoginPromptStore.getState().open('fork', action);
    useLoginPromptStore.getState().confirm();

    setUser({ userId: 'u1' });

    expect(mockCalls).toEqual([
      'invalidate',
      expect.stringContaining('dispatch:'),
      'action',
    ]);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('인증 화면 없이 로그인해도(프로필 시트의 구글 가입 등) 데이터는 새로 받는다', () => {
    setUser({ userId: 'u1' });

    expect(mockInvalidate).toHaveBeenCalledTimes(1);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('인증 화면을 모두 벗어나면 대기 행동을 버려 나중 로그인에 실행되지 않는다', () => {
    const action = jest.fn();
    mockRootState = { routes: [{ name: 'MainTabs' }, { name: 'Login' }] };
    useLoginPromptStore.getState().open('fork', action);
    useLoginPromptStore.getState().confirm();

    mockRootState = { routes: [{ name: 'MainTabs' }] };
    act(() => mockStateListener?.());
    setUser({ userId: 'u1' });

    expect(action).not.toHaveBeenCalled();
  });

  it('로그인 화면에 있는 동안은 대기 행동을 유지한다', () => {
    const action = jest.fn();
    mockRootState = { routes: [{ name: 'MainTabs' }, { name: 'Login' }] };
    useLoginPromptStore.getState().open('fork', action);
    useLoginPromptStore.getState().confirm();

    act(() => mockStateListener?.());
    setUser({ userId: 'u1' });

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('로그아웃 때 탭 안쪽 글쓰기 화면에 있었으면 메인으로 되돌린다', () => {
    setUser({ userId: 'u1' });
    mockCalls.length = 0;
    mockRootState = {
      routes: [
        {
          name: 'MainTabs',
          state: {
            routes: [
              {
                name: 'CommunityTab',
                state: {
                  routes: [{ name: 'CommunityMain' }, { name: 'CommunityCreate' }],
                },
              },
            ],
          },
        },
      ],
    };

    setUser(null);

    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  });

  it('로그아웃 때 읽는 화면에 있었으면 그대로 둔다', () => {
    setUser({ userId: 'u1' });
    mockRootState = {
      routes: [
        {
          name: 'MainTabs',
          state: {
            routes: [
              { name: 'CommunityTab', state: { routes: [{ name: 'CommunityDetail' }] } },
            ],
          },
        },
      ],
    };

    setUser(null);

    expect(mockReset).not.toHaveBeenCalled();
  });
});
