import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import SignupScreen from '../SignupScreen';
import { SignupScreenView } from '../SignupScreen.view';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockPopTo = jest.fn();
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useNavigation: () => ({
      goBack: mockGoBack,
      navigate: mockNavigate,
      popTo: mockPopTo,
    }),

    useFocusEffect: (effect: React.EffectCallback) =>
      React.useEffect(effect, [effect]),
  };
});

const mockLogin = jest.fn(() => Promise.resolve());
const mockSetNeedsThemeSelection = jest.fn();
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) =>
    selector({
      login: mockLogin,
      setNeedsThemeSelection: mockSetNeedsThemeSelection,
      isLoading: false,
    }),
}));

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showAlert: mockShowAlert,
  }),
}));

jest.mock('react-native-toast-message', () => ({
  show: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, left: 0, right: 0, bottom: 34 }),
}));

describe('SignupScreen components & agreement validation', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders SignupScreen correctly', () => {
    let renderer: any;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<SignupScreen />);
    });
    expect(renderer).toBeDefined();
  });

  it('renders SignupScreenView step 3 with agreement checkbox correctly', () => {
    const form = {
      email: 'test@example.com',
      verificationCode: '123456',
      password: 'password123!',
      confirmPassword: 'password123!',
      nickname: '닉네임',
      gender: 'male',
      birthdate: '2000-01-01',
    };

    const mockOnChange = jest.fn();
    const mockOnSendEmail = jest.fn();
    const mockOnEditEmail = jest.fn();
    const mockOnNextStep = jest.fn();
    const mockOnPrevStep = jest.fn();
    const mockSetFocusedField = jest.fn();
    const mockSetIsPasswordVisible = jest.fn();
    const mockSetIsConfirmPasswordVisible = jest.fn();
    const mockFormatTime = jest.fn(() => '5:00');
    const mockOnChangeAgreement = jest.fn();

    let view: any;
    ReactTestRenderer.act(() => {
      view = ReactTestRenderer.create(
        <SignupScreenView
          step={3}
          totalSteps={3}
          form={form}
          errors={{}}
          focusSeq={0}
          isPasswordVisible={false}
          isConfirmPasswordVisible={false}
          isSendingEmail={false}
          isVerifying={false}
          isSubmitting={false}
          showVerificationInput={false}
          isEmailVerified={true}
          isCodeExpired={false}
          resendCooldown={0}
          nicknameStatus="available"
          focusedField={null}
          timeLeft={300}
          passwordRequirements={{ hasMinLength: true, hasCombination: true }}
          isPasswordMatch={true}
          isNextEnabled={false} 
          isEmailTaken={false}
          isAgreed={false}
          onChangeAgreement={mockOnChangeAgreement}
          onChange={mockOnChange}
          onSendEmail={mockOnSendEmail}
          onEditEmail={mockOnEditEmail}
          onNextStep={mockOnNextStep}
          onPrevStep={mockOnPrevStep}
          setFocusedField={mockSetFocusedField}
          setIsPasswordVisible={mockSetIsPasswordVisible}
          setIsConfirmPasswordVisible={mockSetIsConfirmPasswordVisible}
          formatTime={mockFormatTime}
        />
      );
    });

    const checkboxWrapper = view.root.findByProps({ testID: 'agreement-checkbox' });
    expect(checkboxWrapper).toBeTruthy();

    ReactTestRenderer.act(() => {
      checkboxWrapper.props.onPress();
    });
    expect(mockOnChangeAgreement).toHaveBeenCalledWith(true);
  });

  it('이메일 인증 요청을 같은 렌더에서 연속 실행해도 한 번만 전송한다', async () => {
    let resolveRequest: (value: unknown) => void = () => undefined;
    const request = new Promise(resolve => {
      resolveRequest = resolve;
    });
    mockedAxios.post.mockReturnValue(request as never);

    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });

    let props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => {
      props.onChange('email', 'user@example.com');
    });
    props = screen!.root.findByType(SignupScreenView).props;

    let first: Promise<unknown>;
    let second: Promise<unknown>;
    ReactTestRenderer.act(() => {
      first = props.onSendEmail();
      second = props.onSendEmail();
    });

    expect(mockedAxios.post).toHaveBeenCalledTimes(1);
    await ReactTestRenderer.act(async () => {
      resolveRequest({ data: {} });
      await Promise.all([first!, second!]);
    });
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('이메일 수정 후 이전 인증번호 확인 응답을 무시한다', async () => {
    let resolveVerification: (value: unknown) => void = () => undefined;
    const verificationPromise = new Promise(resolve => {
      resolveVerification = resolve;
    });
    mockedAxios.post
      .mockResolvedValueOnce({ data: {} })
      .mockImplementationOnce(() => verificationPromise as never);

    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });

    let props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => {
      props.onChange('email', 'before@example.com');
    });
    props = screen!.root.findByType(SignupScreenView).props;

    await ReactTestRenderer.act(async () => {
      await props.onSendEmail();
    });

    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => {
      props.onChange('verificationCode', '123456');
    });
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });

    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => {
      props.onEditEmail();
    });

    await ReactTestRenderer.act(async () => {
      resolveVerification({ data: { verificationToken: 'old-token' } });
      await verificationPromise;
    });

    props = screen!.root.findByType(SignupScreenView).props;
    expect(props.step).toBe(1);
    expect(props.isEmailVerified).toBe(false);
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('닉네임을 바꾸면 이전 중복 확인 응답을 무시한다', async () => {
    let resolveNickname: (value: unknown) => void = () => undefined;
    const nicknamePromise = new Promise(resolve => {
      resolveNickname = resolve;
    });
    mockedAxios.post.mockImplementation(url => {
      if (url === '/api/auth/email/verification') {
        return Promise.resolve({ data: {} });
      }
      if (url === '/api/auth/email/verification/confirm') {
        return Promise.resolve({ data: { verificationToken: 'token' } });
      }
      return nicknamePromise as never;
    });

    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });

    let props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => props.onChange('email', 'user@example.com'));
    props = screen!.root.findByType(SignupScreenView).props;
    await ReactTestRenderer.act(async () => props.onSendEmail());

    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() =>
      props.onChange('verificationCode', '123456'),
    );
    await ReactTestRenderer.act(async () => {
      await Promise.resolve();
    });
    ReactTestRenderer.act(() => jest.advanceTimersByTime(700));

    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => {
      props.onChange('password', 'password1!');
      props.onChange('confirmPassword', 'password1!');
    });
    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => props.onNextStep());

    props = screen!.root.findByType(SignupScreenView).props;
    ReactTestRenderer.act(() => props.onChange('nickname', '테스터'));
    ReactTestRenderer.act(() => jest.advanceTimersByTime(500));
    ReactTestRenderer.act(() => props.onChange('nickname', ''));

    await ReactTestRenderer.act(async () => {
      resolveNickname({ data: { nicknameAvailable: true } });
      await nicknamePromise;
    });

    props = screen!.root.findByType(SignupScreenView).props;
    expect(props.form.nickname).toBe('');
    expect(props.nicknameStatus).toBe('idle');
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('닉네임 확인이 연결 문제로 실패하면 버튼으로 다시 확인한다', async () => {
    let isOffline = true;
    mockedAxios.post.mockImplementation(url => {
      if (url === '/api/auth/email/verification') {
        return Promise.resolve({ data: {} });
      }
      if (url === '/api/auth/email/verification/confirm') {
        return Promise.resolve({ data: { verificationToken: 'token' } });
      }
      return isOffline
        ? Promise.reject(
            Object.assign(new Error('Network Error'), { isAxiosError: true }),
          )
        : (Promise.resolve({ data: { nicknameAvailable: true } }) as never);
    });

    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });
    const view = () => screen!.root.findByType(SignupScreenView).props;
    const wait = (ms: number) =>
      ReactTestRenderer.act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
      });

    ReactTestRenderer.act(() => view().onChange('email', 'user@example.com'));
    await ReactTestRenderer.act(async () => view().onSendEmail());
    ReactTestRenderer.act(() => view().onChange('verificationCode', '123456'));
    await wait(0);
    await wait(700);
    ReactTestRenderer.act(() => {
      view().onChange('password', 'password1!');
      view().onChange('confirmPassword', 'password1!');
    });
    ReactTestRenderer.act(() => view().onNextStep());
    ReactTestRenderer.act(() => view().onChange('nickname', '테스터'));
    await wait(500);
    expect(view().errors.nickname).toBe(
      '인터넷 연결을 확인하고 다시 시도해 주세요.',
    );

    isOffline = false;
    ReactTestRenderer.act(() => view().onNextStep());
    expect(view().errors.nickname).toBeUndefined();
    await wait(500);
    expect(view().nicknameStatus).toBe('available');
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('1단계 아래 버튼은 인증번호를 보내고, 보낸 뒤에는 인증번호를 확인한다', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: {} });
    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });
    const view = () => screen!.root.findByType(SignupScreenView).props;
    const press = (label: string) =>
      screen!.root
        .findAll(node => node.props.accessibilityLabel === label)
        .find(node => node.props.onPress)!
        .props.onPress();

    expect(view().isNextEnabled).toBe(false);
    ReactTestRenderer.act(() => view().onChange('email', 'user@example.com'));
    expect(view().isNextEnabled).toBe(true);
    await ReactTestRenderer.act(async () => press('인증번호 받기'));
    expect(view().showVerificationInput).toBe(true);
    expect(view().isNextEnabled).toBe(false);

    ReactTestRenderer.act(() => press('다음'));
    expect(view().errors.verificationCode).toBe(
      '인증번호 6자리를 입력해 주세요.',
    );
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('이미 가입된 이메일이면 아래 버튼이 그 이메일로 로그인하러 보낸다', async () => {
    mockedAxios.post.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: { code: 'AUTH_004', message: '중복' } },
    });
    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });
    const view = () => screen!.root.findByType(SignupScreenView).props;
    const labels = () =>
      screen!.root
        .findAll(node => !!node.props.accessibilityLabel)
        .map(node => node.props.accessibilityLabel);

    ReactTestRenderer.act(() => view().onChange('email', 'used@example.com'));
    await ReactTestRenderer.act(async () => view().onNextStep());
    expect(labels()).toContain('이 이메일로 로그인');

    ReactTestRenderer.act(() => view().onNextStep());
    expect(mockPopTo).toHaveBeenCalledWith('Login', {
      email: 'used@example.com',
    });

    ReactTestRenderer.act(() => view().onChange('email', 'new@example.com'));
    expect(labels()).toContain('인증번호 받기');
    ReactTestRenderer.act(() => screen!.unmount());
  });

  it('인증 시간이 지나면 아래 버튼으로 인증번호를 다시 받는다', async () => {
    mockedAxios.post.mockResolvedValue({ data: {} });
    let screen: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      screen = ReactTestRenderer.create(<SignupScreen />);
    });
    const view = () => screen!.root.findByType(SignupScreenView).props;

    ReactTestRenderer.act(() => view().onChange('email', 'user@example.com'));
    await ReactTestRenderer.act(async () => view().onNextStep());
    jest.setSystemTime(Date.now() + 11 * 60 * 1000);
    ReactTestRenderer.act(() => jest.advanceTimersByTime(1000));
    expect(view().isCodeExpired).toBe(true);
    expect(view().isNextEnabled).toBe(true);

    await ReactTestRenderer.act(async () => view().onNextStep());
    expect(mockedAxios.post).toHaveBeenCalledTimes(2);
    expect(view().isCodeExpired).toBe(false);
    ReactTestRenderer.act(() => screen!.unmount());
  });
});
