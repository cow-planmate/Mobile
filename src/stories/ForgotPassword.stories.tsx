import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  ForgotPasswordScreenView,
  type ForgotPasswordErrors,
  type TempPasswordStatus,
} from '../features/auth/screens/ForgotPasswordScreen.view';

const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]+$/;
const EMAIL = 'traveler@example.com';

type Initial = {
  step?: number;
  email?: string;
  verificationCode?: string;
  errors?: ForgotPasswordErrors;
  showVerificationInput?: boolean;
  isCodeExpired?: boolean;
  isSendingEmail?: boolean;
  isVerifying?: boolean;
  resendCooldown?: number;
  timeLeft?: number;
  tempPasswordStatus?: TempPasswordStatus;
};

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

/**
 * 비밀번호 찾기 2단계를 서버 없이 움직여 보는 틀. 입력하면 값이 바뀌고,
 * 인증번호를 6자리 쓰면 인증이 끝나 2단계(임시 비밀번호 발송)로 넘어간다.
 */
function ForgotPasswordHarness({ initial = {} }: { initial?: Initial }) {
  const [step, setStep] = useState(initial.step ?? 1);
  const [email, setEmail] = useState(initial.email ?? '');
  const [verificationCode, setVerificationCode] = useState(
    initial.verificationCode ?? '',
  );
  const [showVerificationInput, setShowVerificationInput] = useState(
    initial.showVerificationInput ?? false,
  );
  const [focusedField, setFocusedField] = useState<string | null>(null);

  return (
    <ForgotPasswordScreenView
      step={step}
      totalSteps={2}
      email={email}
      verificationCode={verificationCode}
      errors={initial.errors ?? {}}
      focusSeq={0}
      isSendingEmail={initial.isSendingEmail ?? false}
      isVerifying={initial.isVerifying ?? false}
      isEmailFormatValid={EMAIL_REGEX.test(email.trim())}
      showVerificationInput={showVerificationInput}
      isEmailVerified={step === 2}
      isCodeExpired={initial.isCodeExpired ?? false}
      resendCooldown={initial.resendCooldown ?? 0}
      focusedField={focusedField}
      timeLeft={initial.timeLeft ?? 300}
      tempPasswordStatus={initial.tempPasswordStatus ?? 'idle'}
      onEmailChange={setEmail}
      onVerificationCodeChange={code => {
        setVerificationCode(code);
        if (code.length === 6) setStep(2);
      }}
      onSendVerificationEmail={() => setShowVerificationInput(true)}
      onEditEmail={() => {
        setShowVerificationInput(false);
        setVerificationCode('');
      }}
      onNextStep={() => setShowVerificationInput(true)}
      onRetryTempPassword={action('임시 비밀번호 다시 받기')}
      onGoToLogin={action('로그인으로 이동')}
      onPrevStep={() => {
        if (step > 1) setStep(step - 1);
        else action('뒤로')();
      }}
      setFocusedField={setFocusedField}
      formatTime={formatTime}
    />
  );
}

const meta = {
  title: '01. 로그인·가입/03. 비밀번호 찾기',
  component: ForgotPasswordHarness,
  // 화면이 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof ForgotPasswordHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Email: Story = {
  name: '01. 1단계 이메일 입력',
};

export const Case02Code: Story = {
  name: '02. 1단계 인증번호 입력',
  args: {
    initial: { email: EMAIL, showVerificationInput: true, timeLeft: 178 },
  },
};

export const Case03CodeError: Story = {
  name: '03. 1단계 인증번호 오류',
  args: {
    initial: {
      email: EMAIL,
      verificationCode: '12345',
      showVerificationInput: true,
      errors: { verificationCode: '인증번호가 맞지 않아요.' },
      timeLeft: 120,
    },
  },
};

export const Case04CodeExpired: Story = {
  name: '04. 1단계 인증번호 시간 만료',
  args: {
    initial: {
      email: EMAIL,
      showVerificationInput: true,
      isCodeExpired: true,
      timeLeft: 0,
    },
  },
};

export const Case05Sending: Story = {
  name: '05. 1단계 인증번호 보내는 중',
  args: { initial: { email: EMAIL, isSendingEmail: true } },
};

export const Case06TempSending: Story = {
  name: '06. 2단계 임시 비밀번호 보내는 중',
  args: {
    initial: { step: 2, email: EMAIL, tempPasswordStatus: 'sending' },
  },
};

export const Case07TempSent: Story = {
  name: '07. 2단계 임시 비밀번호 발송 완료',
  args: { initial: { step: 2, email: EMAIL, tempPasswordStatus: 'sent' } },
};

export const Case08TempFailed: Story = {
  name: '08. 2단계 발송 실패',
  args: { initial: { step: 2, email: EMAIL, tempPasswordStatus: 'failed' } },
};
