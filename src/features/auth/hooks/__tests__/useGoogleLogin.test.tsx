import React from 'react';
import { Platform } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { useGoogleLogin } from '../useGoogleLogin';
import { GoogleSignInCanceledError } from '../../../../utils/googleSignIn';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const mockOauthLogin = jest.fn(() => Promise.resolve());
const mockGoogleIdTokenLogin = jest.fn();
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) =>
    selector({
      oauthLogin: mockOauthLogin,
      googleIdTokenLogin: mockGoogleIdTokenLogin,
    }),
}));

const mockRequestGoogleIdToken = jest.fn();
jest.mock('../../../../utils/googleSignIn', () => {
  const actual = jest.requireActual('../../../../utils/googleSignIn');
  return {
    ...actual,
    requestGoogleIdToken: () => mockRequestGoogleIdToken(),
  };
});

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

// 신뢰할 출처는 .env가 아니라 테스트가 정한 값으로 고정한다.
const WEB_CALLBACK = 'https://web.planmate.example/oauth/callback';
const API = 'https://api.planmate.example';
jest.mock('../../snsCallbackConfig', () => ({
  getTrustedSnsOrigins: () => [
    'https://api.planmate.example',
    'https://web.planmate.example/oauth/callback',
  ],
}));

let hook: ReturnType<typeof useGoogleLogin>;
const onCancel = jest.fn();
const Probe = ({ onError }: { onError: (m: string) => void }) => {
  hook = useGoogleLogin({ onError, onCancel });
  return null;
};

describe('useGoogleLogin - 웹뷰 이동 가로채기', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  const onError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(<Probe onError={onError} />);
    });
    ReactTestRenderer.act(() => hook.startGoogleLogin());
  });

  afterEach(() => ReactTestRenderer.act(() => tree.unmount()));

  it('웹 프론트로 돌아온 실패 콜백은 페이지를 열지 않고 앱이 안내한다', async () => {
    let allowed = true;
    await ReactTestRenderer.act(async () => {
      allowed = hook.handleSnsShouldStartLoad({
        url: `${WEB_CALLBACK}?status=FAIL&reason=INVALID_STATE`,
      });
    });

    expect(allowed).toBe(false);
    expect(hook.snsAuthUrl).toBeNull();
    expect(mockShowAlert).toHaveBeenCalledTimes(1);
    expect(mockShowAlert.mock.calls[0][0].title).toBe('로그인하지 못했어요');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('성공 콜백은 페이지를 열지 않고 code로 로그인한다', async () => {
    let allowed = true;
    await ReactTestRenderer.act(async () => {
      allowed = hook.handleSnsShouldStartLoad({
        url: `${WEB_CALLBACK}?status=SUCCESS&code=login-code`,
      });
    });

    expect(allowed).toBe(false);
    expect(mockOauthLogin).toHaveBeenCalledWith('login-code', 'google');
  });

  it('추가 정보가 필요하면 가입 화면으로 보낸다', async () => {
    await ReactTestRenderer.act(async () => {
      hook.handleSnsShouldStartLoad({
        url: `${WEB_CALLBACK}?status=NEED_ADDITIONAL_INFO&signupId=s1&needEmail=true`,
      });
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      'OAuthAdditionalInfo',
      expect.objectContaining({ signupId: 's1', needEmail: true }),
    );
  });

  it('API 서버로 돌아온 콜백도 같은 방식으로 처리한다', async () => {
    let allowed = true;
    await ReactTestRenderer.act(async () => {
      allowed = hook.handleSnsShouldStartLoad({
        url: `${API}/api/oauth/google/callback?status=SUCCESS&code=c2`,
      });
    });
    expect(allowed).toBe(false);
    expect(mockOauthLogin).toHaveBeenCalledWith('c2', 'google');
  });

  it('구글 로그인 중간 페이지는 그대로 열어 준다', () => {
    expect(
      hook.handleSnsShouldStartLoad({
        url: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=x',
      }),
    ).toBe(true);
    expect(mockShowAlert).not.toHaveBeenCalled();
    expect(mockOauthLogin).not.toHaveBeenCalled();
  });

  it('신뢰하지 않는 곳이 status를 달아 보내도 code를 받지 않는다', () => {
    const allowed = hook.handleSnsShouldStartLoad({
      url: 'https://evil.example/cb?status=SUCCESS&code=stolen',
    });
    expect(allowed).toBe(true);
    expect(mockOauthLogin).not.toHaveBeenCalled();
  });
});

describe('useGoogleLogin - 안드로이드 네이티브 로그인', () => {
  const originalOS = Platform.OS;
  let tree: ReactTestRenderer.ReactTestRenderer;
  const onError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(<Probe onError={onError} />);
    });
  });

  afterEach(() => {
    Platform.OS = originalOS;
    ReactTestRenderer.act(() => tree.unmount());
  });

  it('웹뷰를 열지 않고 ID 토큰을 서버에 보낸다', async () => {
    mockRequestGoogleIdToken.mockResolvedValueOnce('id-token');
    mockGoogleIdTokenLogin.mockResolvedValueOnce({ status: 'SUCCESS' });

    await ReactTestRenderer.act(async () => hook.startGoogleLogin());

    expect(hook.snsAuthUrl).toBeNull();
    expect(mockGoogleIdTokenLogin).toHaveBeenCalledWith('id-token');
    expect(onError).not.toHaveBeenCalled();
  });

  it('신규 회원이면 가입 화면으로 보낸다', async () => {
    mockRequestGoogleIdToken.mockResolvedValueOnce('id-token');
    mockGoogleIdTokenLogin.mockResolvedValueOnce({
      status: 'NEED_ADDITIONAL_INFO',
      signupId: 's9',
      needEmail: false,
    });

    await ReactTestRenderer.act(async () => hook.startGoogleLogin());

    expect(mockNavigate).toHaveBeenCalledWith('OAuthAdditionalInfo', {
      signupId: 's9',
      needEmail: false,
      provider: 'google',
    });
  });

  it('사용자가 계정 선택을 닫으면 안내하지 않는다', async () => {
    mockRequestGoogleIdToken.mockRejectedValueOnce(
      new GoogleSignInCanceledError(),
    );

    await ReactTestRenderer.act(async () => hook.startGoogleLogin());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(mockGoogleIdTokenLogin).not.toHaveBeenCalled();
  });

  it('서버가 거절하면 서버 문구로 안내한다', async () => {
    mockRequestGoogleIdToken.mockResolvedValueOnce('id-token');
    mockGoogleIdTokenLogin.mockRejectedValueOnce({
      response: {
        status: 409,
        data: { code: 'OAUTH_005', message: '다른 방식으로 가입된 이메일이에요.' },
      },
    });

    await ReactTestRenderer.act(async () => hook.startGoogleLogin());

    expect(onError).toHaveBeenCalledWith('다른 방식으로 가입된 이메일이에요.');
  });

  it('기기 오류는 기기가 알려 준 문구로 안내한다', async () => {
    mockRequestGoogleIdToken.mockRejectedValueOnce(
      new Error('기기에 로그인할 구글 계정이 없어요.'),
    );

    await ReactTestRenderer.act(async () => hook.startGoogleLogin());

    expect(onError).toHaveBeenCalledWith('기기에 로그인할 구글 계정이 없어요.');
  });

  it('로그인 중에 다시 눌러도 한 번만 요청한다', async () => {
    let resolveToken: (v: string) => void = () => {};
    mockRequestGoogleIdToken.mockReturnValueOnce(
      new Promise<string>(resolve => {
        resolveToken = resolve;
      }),
    );
    mockGoogleIdTokenLogin.mockResolvedValueOnce({ status: 'SUCCESS' });

    await ReactTestRenderer.act(async () => {
      hook.startGoogleLogin();
      hook.startGoogleLogin();
      resolveToken('id-token');
    });

    expect(mockRequestGoogleIdToken).toHaveBeenCalledTimes(1);
  });
});
