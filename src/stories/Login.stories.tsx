import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  LoginScreenView,
  type LoginScreenViewProps,
} from '../features/auth/screens/LoginScreen.view';

type Initial = Partial<
  Pick<
    LoginScreenViewProps,
    'form' | 'errors' | 'isLoading' | 'lastLoginMethod' | 'focused'
  >
>;

/**
 * 로그인 화면에 필요한 입력값·포커스 상태를 한 곳에 모은 틀.
 * 글자를 쓰고 칸을 옮겨 볼 수 있고, 로그인·가입 이동은 동작 로그만 남긴다.
 */
function LoginHarness({ initial = {} }: { initial?: Initial }) {
  const [form, setForm] = useState(initial.form ?? { email: '', password: '' });
  const [focused, setFocused] = useState<string | null>(
    initial.focused ?? null,
  );

  return (
    <LoginScreenView
      form={form}
      errors={initial.errors ?? {}}
      focusSeq={0}
      isLoading={initial.isLoading ?? false}
      focused={focused}
      onChange={(key, value) => setForm(prev => ({ ...prev, [key]: value }))}
      onLogin={action('로그인')}
      onFocus={setFocused}
      onBlur={() => setFocused(null)}
      onNavigateToSignup={action('회원가입 이동')}
      onNavigateToForgotPassword={action('비밀번호 찾기 이동')}
      onBack={action('뒤로')}
      onGoogleLogin={action('구글로 로그인')}
      lastLoginMethod={initial.lastLoginMethod ?? null}
      snsAuthUrl={null}
      onSnsClose={action('소셜 로그인 닫기')}
      onSnsNavigationStateChange={action('소셜 로그인 이동')}
    />
  );
}

const meta = {
  title: '01. 로그인·가입/01. 로그인',
  component: LoginHarness,
  // 화면이 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof LoginHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Empty: Story = {
  name: '01. 처음 화면',
};

export const Case02Typing: Story = {
  name: '02. 입력 중',
  args: {
    initial: {
      form: { email: 'traveler@example.com', password: 'planmate1' },
      focused: 'password',
    },
  },
};

export const Case03FieldErrors: Story = {
  name: '03. 칸별 오류',
  args: {
    initial: {
      form: { email: 'traveler@', password: '' },
      errors: {
        email: '올바른 이메일 형식이 아니에요.',
        password: '비밀번호를 입력해 주세요.',
      },
    },
  },
};

export const Case04FormError: Story = {
  name: '04. 로그인 실패',
  args: {
    initial: {
      form: { email: 'traveler@example.com', password: 'wrong-password' },
      errors: { form: '이메일 또는 비밀번호가 맞지 않아요.' },
    },
  },
};

export const Case05Loading: Story = {
  name: '05. 로그인 중',
  args: {
    initial: {
      form: { email: 'traveler@example.com', password: 'planmate1' },
      isLoading: true,
    },
  },
};

export const Case06LastGoogle: Story = {
  name: '06. 지난번에 구글로 로그인',
  args: { initial: { lastLoginMethod: 'google' } },
};
