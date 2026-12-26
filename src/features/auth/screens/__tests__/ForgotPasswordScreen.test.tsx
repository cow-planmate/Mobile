import React from 'react';
import renderer, { act } from 'react-test-renderer';
import axios from 'axios';
import ForgotPasswordScreen from '../ForgotPasswordScreen';

const mockViewProps: { current: any } = { current: null };

jest.mock('../ForgotPasswordScreen.view', () => ({
  ForgotPasswordScreenView: (props: unknown) => {
    mockViewProps.current = props;
    return null;
  },
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
}));

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('ForgotPasswordScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('이메일 수정 후 이전 인증번호 확인 응답을 무시한다', async () => {
    let resolveVerification: (value: unknown) => void = () => undefined;
    const verificationPromise = new Promise(resolve => {
      resolveVerification = resolve;
    });
    mockedAxios.post
      .mockResolvedValueOnce({ data: {} })
      .mockImplementationOnce(() => verificationPromise as never);

    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForgotPasswordScreen />);
    });

    act(() => mockViewProps.current.onEmailChange('before@example.com'));
    await act(async () => {
      await mockViewProps.current.onSendVerificationEmail();
    });

    act(() => mockViewProps.current.onVerificationCodeChange('123456'));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => mockViewProps.current.onEditEmail());
    await act(async () => {
      resolveVerification({ data: { verificationToken: 'old-token' } });
      await verificationPromise;
    });

    expect(mockViewProps.current.step).toBe(1);
    expect(mockViewProps.current.isEmailVerified).toBe(false);
    expect(mockViewProps.current.tempPasswordStatus).toBe('idle');
    act(() => tree!.unmount());
  });

  it('아래 버튼 하나로 인증번호를 받고, 인증이 끝나면 한 번만 다음으로 넘어간다', async () => {
    mockedAxios.post
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: { verificationToken: 'token' } })
      .mockResolvedValueOnce({ data: {} });
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForgotPasswordScreen />);
    });

    act(() => mockViewProps.current.onEmailChange('user@example.com'));
    await act(async () => mockViewProps.current.onNextStep());
    expect(mockViewProps.current.showVerificationInput).toBe(true);

    act(() => mockViewProps.current.onNextStep());
    expect(mockViewProps.current.errors.verificationCode).toBe(
      '인증번호 6자리를 입력해 주세요.',
    );

    await act(async () =>
      mockViewProps.current.onVerificationCodeChange('123456'),
    );
    expect(mockViewProps.current.isEmailVerified).toBe(true);
    await act(async () => mockViewProps.current.onNextStep());
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockViewProps.current.step).toBe(2);
    expect(
      mockedAxios.post.mock.calls.filter(
        ([url]) => url === '/api/auth/password/email',
      ),
    ).toHaveLength(1);
    act(() => tree!.unmount());
  });

  it('인증 시간이 지나면 아래 버튼으로 인증번호를 다시 받는다', async () => {
    mockedAxios.post.mockResolvedValue({ data: {} });
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<ForgotPasswordScreen />);
    });

    act(() => mockViewProps.current.onEmailChange('user@example.com'));
    await act(async () => mockViewProps.current.onNextStep());
    jest.setSystemTime(Date.now() + 11 * 60 * 1000);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(mockViewProps.current.isCodeExpired).toBe(true);

    await act(async () => mockViewProps.current.onNextStep());
    expect(mockedAxios.post).toHaveBeenCalledTimes(2);
    expect(mockViewProps.current.isCodeExpired).toBe(false);
    act(() => tree!.unmount());
  });
});
