import { useEffect, useRef } from 'react';
import { StackActions } from '@react-navigation/native';
import { useAuthStore } from '../store/useAuthStore';
import { useLoginPromptStore } from '../store/useLoginPromptStore';
import { navigationRef } from './navigationRef';
import { resolveAuthTransition, shouldDropPendingAction } from './authTransition';

const rootRouteNames = (): string[] =>
  navigationRef.getRootState()?.routes.map(route => route.name) ?? [];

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

    const transition = resolveAuthTransition(
      wasLoggedIn,
      isLoggedIn,
      rootRouteNames(),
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
