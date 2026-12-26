import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  OAuthAdditionalInfoScreenView,
  type OAuthAdditionalInfoErrors,
  type OAuthAdditionalInfoForm,
} from '../features/auth/screens/OAuthAdditionalInfoScreen.view';

type Initial = {
  needEmail?: boolean;
  form?: OAuthAdditionalInfoForm;
  errors?: OAuthAdditionalInfoErrors;
  isSubmitting?: boolean;
  isAgreed?: boolean;
};

const EMPTY: OAuthAdditionalInfoForm = {
  email: '',
  birthdate: '',
  gender: '',
};
const FILLED: OAuthAdditionalInfoForm = {
  email: 'traveler@example.com',
  birthdate: '1998-04-12',
  gender: 'female',
};

/** 소셜 로그인 뒤 받는 추가 정보 화면을 서버 없이 움직여 보는 틀. */
function OAuthHarness({ initial = {} }: { initial?: Initial }) {
  const needEmail = initial.needEmail ?? true;
  const [form, setForm] = useState(initial.form ?? EMPTY);
  const [isAgreed, setIsAgreed] = useState(initial.isAgreed ?? false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  return (
    <OAuthAdditionalInfoScreenView
      needEmail={needEmail}
      form={form}
      errors={initial.errors ?? {}}
      isSubmitting={initial.isSubmitting ?? false}
      isCompleteEnabled={
        (!needEmail || !!form.email) &&
        !!form.birthdate &&
        !!form.gender &&
        isAgreed
      }
      isAgreed={isAgreed}
      onChangeAgreement={setIsAgreed}
      focusedField={focusedField}
      onChange={(field, value) =>
        setForm(
          prev => ({ ...prev, [field]: value } as OAuthAdditionalInfoForm),
        )
      }
      onComplete={action('가입하기')}
      onBack={action('뒤로')}
      setFocusedField={setFocusedField}
    />
  );
}

const meta = {
  title: '01. 로그인·가입/05. 소셜 추가 정보',
  component: OAuthHarness,
  // 화면이 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof OAuthHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01NeedEmail: Story = {
  name: '01. 이메일도 필요한 경우',
};

export const Case02NoEmail: Story = {
  name: '02. 이메일은 이미 있는 경우',
  args: { initial: { needEmail: false } },
};

export const Case03Filled: Story = {
  name: '03. 입력 완료',
  args: { initial: { form: FILLED, isAgreed: true } },
};

export const Case04Errors: Story = {
  name: '04. 칸별 오류',
  args: {
    initial: {
      form: { ...EMPTY, email: 'traveler@' },
      errors: {
        email: '올바른 이메일 형식이 아니에요.',
        birthdate: '생년월일 8자리를 입력해 주세요.',
        gender: '성별을 선택해 주세요.',
        agreement: '개인정보 수집·이용에 동의해 주세요.',
      },
    },
  },
};

export const Case05Submitting: Story = {
  name: '05. 완료 처리 중',
  args: { initial: { form: FILLED, isAgreed: true, isSubmitting: true } },
};
