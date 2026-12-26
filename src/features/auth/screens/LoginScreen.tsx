import React, { useState } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { LoginScreenView, LoginErrors } from './LoginScreen.view';
import { useGoogleLogin } from '../hooks/useGoogleLogin';
import {
  parseBackendError,
  getDisplayErrorMessage,
} from '../../../utils/errorHandler';
import { useSubmitLock } from '../../../hooks/useSubmitLock';

const INVALID_CREDENTIALS_CODE = 'AUTH_003';

const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]+$/;

type LoginScreenProps = {
  navigation: {
    navigate: (screen: string, params?: any) => void;
    goBack: () => void;
  };
  route?: { params?: { email?: string } };
};

export default function LoginScreen({ navigation, route }: LoginScreenProps) {
  const lastLoginEmail = useAuthStore(state => state.lastLoginEmail);
  const [form, setForm] = useState({
    email: lastLoginEmail || '',
    password: '',
  });
  const [focused, setFocused] = useState<string | null>(null);

  const [errors, setErrors] = useState<LoginErrors>({});
  const [focusSeq, setFocusSeq] = useState(0);

  const login = useAuthStore(state => state.login);
  const isLoading = useAuthStore(state => state.isLoading);
  const {
    snsAuthUrl,
    startGoogleLogin,
    closeSns,
    handleSnsNavigationStateChange,
    handleSnsShouldStartLoad,
  } = useGoogleLogin({ onError: message => setErrors({ form: message }) });

  React.useEffect(() => {
    if (!lastLoginEmail) return;
    setForm(prev => (prev.email ? prev : { ...prev, email: lastLoginEmail }));
  }, [lastLoginEmail]);

  // 가입하려던 이메일이 이미 있어 로그인으로 넘어온 경우 그 이메일을 채워 준다.
  const routeEmail = route?.params?.email;
  React.useEffect(() => {
    if (!routeEmail) return;
    setForm({ email: routeEmail, password: '' });
    setErrors({});
  }, [routeEmail]);

  const handleChange = (key: 'email' | 'password', value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => {
      if (!prev[key] && !prev.form) return prev;
      const next = { ...prev };
      delete next[key];
      delete next.form;
      return next;
    });
  };

  const { runExclusive: runLoginExclusive } = useSubmitLock();

  const handleLogin = () =>
    runLoginExclusive(async () => {
      const email = form.email.trim();
      const next: LoginErrors = {};

      if (!email) {
        next.email = '이메일을 입력해 주세요.';
      } else if (!EMAIL_REGEX.test(email)) {
        next.email = '이메일 형식을 확인해 주세요.';
      }

      if (!form.password) {
        next.password = '비밀번호를 입력해 주세요.';
      }

      if (next.email || next.password) {
        setErrors(next);
        setFocusSeq(seq => seq + 1);
        return;
      }

      setErrors({});

      try {
        await login(email, form.password);
      } catch (e) {
        const { code } = parseBackendError(e);
        const isBadCredentials = code === INVALID_CREDENTIALS_CODE;

        setErrors({
          form: isBadCredentials
            ? '이메일 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.'
            : getDisplayErrorMessage(
                e,
                '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.',
              ),
        });
        setFocusSeq(seq => seq + 1);
      }
    });

  return (
    <LoginScreenView
      form={form}
      errors={errors}
      focusSeq={focusSeq}
      isLoading={isLoading}
      focused={focused}
      onChange={handleChange}
      onLogin={handleLogin}
      onFocus={setFocused}
      onBlur={() => setFocused(null)}
      onNavigateToSignup={() => navigation.navigate('Signup')}
      onNavigateToForgotPassword={() => navigation.navigate('ForgotPassword')}
      onBack={() => navigation.goBack()}
      onGoogleLogin={startGoogleLogin}
      snsAuthUrl={snsAuthUrl}
      onSnsClose={closeSns}
      onSnsNavigationStateChange={handleSnsNavigationStateChange}
      onSnsShouldStartLoad={handleSnsShouldStartLoad}
    />
  );
}
