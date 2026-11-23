import { useEffect, useRef } from 'react';
import { StackActions } from '@react-navigation/native';
import { useAuthStore } from '../store/useAuthStore';
import { useLoginPromptStore } from '../store/useLoginPromptStore';
import { queryClient } from '../api/queryClient';
import { navigationRef } from './navigationRef';
import type { NavigationState, PartialState } from '@react-navigation/native';
import { resolveAuthTransition, shouldDropPendingAction } from './authTransition';

type AnyState = NavigationState | PartialState<NavigationState>;

const rootRouteNames = (): string[] =>
  navigationRef.getRootState()?.routes.map(route => route.name) ?? [];

/** 루트 아래 탭·중첩 스택에 쌓인 화면 이름을 모두 모은다(루트 화면은 제외). */
const nestedRouteNames = (): string[] => {
  const names: string[] = [];
  const visit = (state?: AnyState) => {
    state?.routes.forEach(route => {
      names.push(route.name);
      visit(route.state);
    });
  };
  navigationRef.getRootState()?.routes.forEach(route => visit(route.state));
  return names;
};

/**
 * 로그인·로그아웃으로 화면을 정리하고, 로그인 뒤에 이어서 할 행동을 실행한다.
 *
 * 로그인 화면에서 행동 없이 뒤로 나온 경우에는 보관해 둔 행동을 버려, 나중에
 * 다른 경로로 로그인했을 때 예전 행동이 뒤늦게 실행되지 않게 한다.
 */
export function useAuthTransitions() {
  const isLoggedIn = useAuthStore(state => !!state.user);
  const wasLoggedInRef = useRef(isLoggedIn);

  useEffect(() => {
    const wasLoggedIn = wasLoggedInRef.current;
    wasLoggedInRef.current = isLoggedIn;
    if (wasLoggedIn === isLoggedIn || !navigationRef.isReady()) return;

    // 비회원 때 받아 둔 목록·반응 상태는 로그인한 사용자 기준과 다르다.
    if (isLoggedIn) void queryClient.invalidateQueries();

    const transition = resolveAuthTransition(
      wasLoggedIn,
      isLoggedIn,
      rootRouteNames(),
      nestedRouteNames(),
    );
    if (transition.type === 'popAuth') {
      navigationRef.dispatch(StackActions.pop(transition.count));
    } else if (transition.type === 'resetToMain') {
      navigationRef.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }

    if (isLoggedIn) {
      useLoginPromptStore.getState().takePendingAction()?.();
    }
  }, [isLoggedIn]);

  useEffect(
    () =>
      navigationRef.addListener('state', () => {
        const loggedIn = !!useAuthStore.getState().user;
        if (shouldDropPendingAction(loggedIn, rootRouteNames())) {
          useLoginPromptStore.getState().dismiss();
        }
      }),
    [],
  );
}
