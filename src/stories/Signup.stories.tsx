import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  SignupScreenView,
  type SignupErrors,
} from '../features/auth/screens/SignupScreen.view';
import type { NicknameStatus } from '../features/auth/screens/SignupScreen';
import { getPasswordRequirements } from '../utils/passwordPolicy';

const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]+$/;

const EMPTY_FORM = {
  email: '',
  verificationCode: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  gender: '',
  birthdate: '',
};

// 단계마다 앞 단계를 마친 값으로 채워 둔다.
const DONE_EMAIL = {
  ...EMPTY_FORM,
  email: 'traveler@example.com',
  verificationCode: '123456',
};
const DONE_PASSWORD = {
  ...DONE_EMAIL,
  password: 'planmate1!',
  confirmPassword: 'planmate1!',
};
const DONE_PROFILE = {
  ...DONE_PASSWORD,
  nickname: '민영',
  birthdate: '1998-04-12',
  gender: 'female',
};

type Initial = {
  step?: number;
  form?: typeof EMPTY_FORM;
  errors?: SignupErrors;
  showVerificationInput?: boolean;
  isEmailVerified?: boolean;
  isCodeExpired?: boolean;
  isAgreed?: boolean;
  isSubmitting?: boolean;
  nicknameStatus?: NicknameStatus;
  timeLeft?: number;
};

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

/**
 * 회원가입 3단계를 서버 없이 움직여 보는 틀. 입력하면 값이 바뀌고,
 * 인증번호 보내기·인증·닉네임 확인은 입력 길이만 보고 통과시킨다.
 */
function SignupHarness({ initial = {} }: { initial?: Initial }) {
  const [step, setStep] = useState(initial.step ?? 1);
  const [form, setForm] = useState(initial.form ?? EMPTY_FORM);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);
  const [isAgreed, setIsAgreed] = useState(initial.isAgreed ?? false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showVerificationInput, setShowVerificationInput] = useState(
    initial.showVerificationInput ?? false,
  );

  const isEmailFormatValid = EMAIL_REGEX.test(form.email.trim());
  const isEmailVerified =
    initial.isEmailVerified ?? form.verificationCode.length === 6;
  const passwordRequirements = getPasswordRequirements(form.password);
  const isPasswordMatch =
    form.confirmPassword.length > 0 && form.password === form.confirmPassword;
  const nicknameStatus: NicknameStatus =
    initial.nicknameStatus ??
    (form.nickname.trim().length >= 2 ? 'available' : 'idle');

  const isNextEnabled =
    step === 1
      ? showVerificationInput
        ? isEmailVerified
        : isEmailFormatValid
      : step === 2
      ? passwordRequirements.hasMinLength &&
        passwordRequirements.hasCombination &&
        isPasswordMatch
      : nicknameStatus === 'available' &&
        !!form.birthdate &&
        !!form.gender &&
        isAgreed;

  return (
    <SignupScreenView
      step={step}
      totalSteps={3}
      form={form}
      errors={initial.errors ?? {}}
      focusSeq={0}
      isPasswordVisible={isPasswordVisible}
      isConfirmPasswordVisible={isConfirmPasswordVisible}
      isSendingEmail={false}
      isVerifying={false}
      isSubmitting={initial.isSubmitting ?? false}
      showVerificationInput={showVerificationInput}
      isEmailVerified={isEmailVerified}
      isCodeExpired={initial.isCodeExpired ?? false}
      resendCooldown={0}
      nicknameStatus={nicknameStatus}
      focusedField={focusedField}
      timeLeft={initial.timeLeft ?? 300}
      passwordRequirements={passwordRequirements}
      isPasswordMatch={isPasswordMatch}
      isNextEnabled={isNextEnabled}
      isEmailTaken={initial.errors?.email === '이미 가입된 이메일이에요.'}
      isAgreed={isAgreed}
      onChangeAgreement={setIsAgreed}
      onChange={(name, value) => setForm(prev => ({ ...prev, [name]: value }))}
      onSendEmail={() => setShowVerificationInput(true)}
      onEditEmail={() => setShowVerificationInput(false)}
      onNextStep={() => {
        if (step === 1 && !showVerificationInput)
          setShowVerificationInput(true);
        else if (step < 3) setStep(step + 1);
        else action('회원가입 완료')();
      }}
      onPrevStep={() => {
        if (step > 1) setStep(step - 1);
        else action('뒤로')();
      }}
      setFocusedField={setFocusedField}
      setIsPasswordVisible={setIsPasswordVisible}
      setIsConfirmPasswordVisible={setIsConfirmPasswordVisible}
      formatTime={formatTime}
    />
  );
}

const meta = {
  title: '01. 로그인·가입/02. 회원가입',
  component: SignupHarness,
  // 화면이 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof SignupHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Email: Story = {
  name: '01. 1단계 이메일 입력',
};

export const Case02Code: Story = {
  name: '02. 1단계 인증번호 입력',
  args: {
    initial: {
      form: { ...EMPTY_FORM, email: 'traveler@example.com' },
      showVerificationInput: true,
      isEmailVerified: false,
      timeLeft: 178,
    },
  },
};

export const Case03CodeExpired: Story = {
  name: '03. 1단계 인증번호 시간 만료',
  args: {
    initial: {
      form: { ...EMPTY_FORM, email: 'traveler@example.com' },
      showVerificationInput: true,
      isEmailVerified: false,
      isCodeExpired: true,
      timeLeft: 0,
    },
  },
};

export const Case04Verified: Story = {
  name: '04. 1단계 인증 완료',
  args: {
    initial: { form: DONE_EMAIL, showVerificationInput: true },
  },
};

export const Case05Password: Story = {
  name: '05. 2단계 비밀번호 설정',
  args: { initial: { step: 2, form: DONE_EMAIL } },
};

export const Case06PasswordFilled: Story = {
  name: '06. 2단계 비밀번호 입력 완료',
  args: { initial: { step: 2, form: DONE_PASSWORD } },
};

export const Case07Profile: Story = {
  name: '07. 3단계 프로필 설정',
  args: { initial: { step: 3, form: DONE_PASSWORD } },
};

export const Case08ProfileFilled: Story = {
  name: '08. 3단계 입력 완료 (가입 가능)',
  args: {
    initial: { step: 3, form: DONE_PROFILE, isAgreed: true },
  },
};

export const Case09NicknameTaken: Story = {
  name: '09. 3단계 닉네임 중복',
  args: {
    initial: {
      step: 3,
      form: DONE_PROFILE,
      nicknameStatus: 'taken',
      errors: { nickname: '이미 사용 중인 닉네임이에요.' },
    },
  },
};

export const Case10Submitting: Story = {
  name: '10. 3단계 가입 중',
  args: {
    initial: {
      step: 3,
      form: DONE_PROFILE,
      isAgreed: true,
      isSubmitting: true,
    },
  },
};
