export const AUTH_ROUTE_NAMES = [
  'Login',
  'Signup',
  'ForgotPassword',
  'OAuthAdditionalInfo',
] as const;

export type AuthTransition =
  | { type: 'popAuth'; count: number }
  | { type: 'resetToMain' }
  | { type: 'none' };

/** 탭 안쪽 스택에 있으면서 로그인이 있어야 쓸 수 있는 화면. */
export const LOGIN_ONLY_NESTED_ROUTES = [
  'FeedCreate',
  'CommunityCreate',
  'MySchedule',
] as const;

const isAuthRoute = (name: string) =>
  (AUTH_ROUTE_NAMES as readonly string[]).includes(name);

/**
 * 로그인 상태가 바뀐 순간 루트 스택을 어떻게 정리할지 정한다.
 *
 * 로그인하면 끝에 쌓인 인증 화면만 닫아 원래 보던 화면으로 돌아가고,
 * 로그아웃하면 로그인 전용 화면(프로필 등)에 남지 않게 메인으로 되돌린다.
 */
export function resolveAuthTransition(
  wasLoggedIn: boolean,
  isLoggedIn: boolean,
  rootRouteNames: string[],
  nestedRouteNames: string[] = [],
): AuthTransition {
  if (wasLoggedIn === isLoggedIn) return { type: 'none' };

  if (isLoggedIn) {
    let count = 0;
    for (let i = rootRouteNames.length - 1; i >= 0; i -= 1) {
      if (!isAuthRoute(rootRouteNames[i])) break;
      count += 1;
    }
    return count > 0 ? { type: 'popAuth', count } : { type: 'none' };
  }

  const onLoginOnlyScreen =
    rootRouteNames.some(name => name !== 'MainTabs') ||
    nestedRouteNames.some(name =>
      (LOGIN_ONLY_NESTED_ROUTES as readonly string[]).includes(name),
    );
  return onLoginOnlyScreen ? { type: 'resetToMain' } : { type: 'none' };
}

/** 비회원이 인증 화면을 모두 벗어났으면 로그인 뒤에 이어 하려던 행동은 더 이상 유효하지 않다. */
export function shouldDropPendingAction(
  isLoggedIn: boolean,
  rootRouteNames: string[],
): boolean {
  return !isLoggedIn && !rootRouteNames.some(isAuthRoute);
}
