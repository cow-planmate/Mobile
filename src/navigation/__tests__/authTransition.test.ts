import { resolveAuthTransition, shouldDropPendingAction } from '../authTransition';

describe('resolveAuthTransition', () => {
  it('로그인하면 끝에 쌓인 인증 화면을 모두 닫는다', () => {
    expect(
      resolveAuthTransition(false, true, ['MainTabs', 'Login']),
    ).toEqual({ type: 'popAuth', count: 1 });
  });

  it('구글 첫 가입은 로그인·추가 정보 화면을 함께 닫는다', () => {
    expect(
      resolveAuthTransition(false, true, [
        'MainTabs',
        'Login',
        'OAuthAdditionalInfo',
      ]),
    ).toEqual({ type: 'popAuth', count: 2 });
  });

  it('프로필 시트에서 바로 구글 가입하면 추가 정보 화면만 닫는다', () => {
    expect(
      resolveAuthTransition(false, true, ['MainTabs', 'OAuthAdditionalInfo']),
    ).toEqual({ type: 'popAuth', count: 1 });
  });

  it('로그인했는데 닫을 인증 화면이 없으면 그대로 둔다', () => {
    expect(resolveAuthTransition(false, true, ['MainTabs'])).toEqual({
      type: 'none',
    });
  });

  it('로그아웃 때 로그인 전용 화면에 있었으면 메인으로 되돌린다', () => {
    expect(resolveAuthTransition(true, false, ['MainTabs', 'Profile'])).toEqual(
      { type: 'resetToMain' },
    );
  });

  it.each(['FeedCreate', 'CommunityCreate', 'MySchedule'])(
    '로그아웃 때 탭 안쪽의 로그인 전용 화면(%s)에 있었으면 메인으로 되돌린다',
    screen => {
      expect(
        resolveAuthTransition(true, false, ['MainTabs'], ['FeedMain', screen]),
      ).toEqual({ type: 'resetToMain' });
    },
  );

  it('로그아웃 때 탭 안쪽에서 읽는 화면에 있었으면 그대로 둔다', () => {
    expect(
      resolveAuthTransition(
        true,
        false,
        ['MainTabs'],
        ['FeedMain', 'FeedDetail', 'CommunityMain'],
      ),
    ).toEqual({ type: 'none' });
  });

  it('로그아웃 때 메인에 있었으면 그대로 둔다', () => {
    expect(resolveAuthTransition(true, false, ['MainTabs'])).toEqual({
      type: 'none',
    });
  });

  it('로그인 상태가 바뀌지 않으면 아무것도 하지 않는다', () => {
    expect(resolveAuthTransition(true, true, ['MainTabs', 'Profile'])).toEqual({
      type: 'none',
    });
  });
});

describe('shouldDropPendingAction', () => {
  it('비회원이 로그인 화면에서 뒤로 나오면 대기 행동을 버린다', () => {
    expect(shouldDropPendingAction(false, ['MainTabs'])).toBe(true);
  });

  it('로그인 화면에 있는 동안은 유지한다', () => {
    expect(shouldDropPendingAction(false, ['MainTabs', 'Login'])).toBe(false);
  });

  it('로그인 상태에서는 버리지 않는다', () => {
    expect(shouldDropPendingAction(true, ['MainTabs'])).toBe(false);
  });
});
