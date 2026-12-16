import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';
import {
  ChangePasswordScreenView,
  type ChangePasswordErrors,
  type ChangePasswordForm,
} from '../features/auth/screens/ChangePasswordScreen.view';
import { getPasswordRequirements } from '../utils/passwordPolicy';

const EMPTY_FORM: ChangePasswordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const FILLED_FORM: ChangePasswordForm = {
  currentPassword: 'oldplanmate1',
  newPassword: 'planmate2!',
  confirmPassword: 'planmate2!',
};

type Initial = {
  form?: ChangePasswordForm;
  errors?: ChangePasswordErrors;
  isSubmitting?: boolean;
  visible?: boolean;
};

/**
 * 비밀번호 변경 화면을 서버 없이 움직여 보는 틀. 입력하면 조건 체크와 일치 여부가
 * 바로 바뀌고, 눈 아이콘으로 글자를 보이거나 숨길 수 있다.
 */
function ChangePasswordHarness({ initial = {} }: { initial?: Initial }) {
  const [form, setForm] = useState(initial.form ?? EMPTY_FORM);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isCurrentVisible, setIsCurrentVisible] = useState(
    initial.visible ?? false,
  );
  const [isNewVisible, setIsNewVisible] = useState(initial.visible ?? false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(
    initial.visible ?? false,
  );

  const passwordRequirements = getPasswordRequirements(form.newPassword);
  const isPasswordMatch =
    form.confirmPassword.length > 0 &&
    form.newPassword === form.confirmPassword;
  const isSubmitEnabled =
    form.currentPassword.length > 0 &&
    passwordRequirements.hasMinLength &&
    passwordRequirements.hasCombination &&
    isPasswordMatch;

  return (
    <ChangePasswordScreenView
      form={form}
      errors={initial.errors ?? {}}
      passwordRequirements={passwordRequirements}
      isPasswordMatch={isPasswordMatch}
      isSubmitting={initial.isSubmitting ?? false}
      isSubmitEnabled={isSubmitEnabled}
      focusedField={focusedField}
      isCurrentVisible={isCurrentVisible}
      isNewVisible={isNewVisible}
      isConfirmVisible={isConfirmVisible}
      onChange={(field, value) =>
        setForm(prev => ({ ...prev, [field]: value }))
      }
      onSubmit={action('비밀번호 변경')}
      onBack={action('뒤로')}
      setFocusedField={setFocusedField}
      setIsCurrentVisible={setIsCurrentVisible}
      setIsNewVisible={setIsNewVisible}
      setIsConfirmVisible={setIsConfirmVisible}
    />
  );
}

const meta = {
  title: '01. 로그인·가입/04. 비밀번호 변경',
  component: ChangePasswordHarness,
  // 화면이 상태바 높이를 직접 얹는다. 스토리북도 위쪽에 같은 여백을 두므로 끈다.
  parameters: { noSafeArea: true },
} satisfies Meta<typeof ChangePasswordHarness>;

export default meta;
type Story = StoryObj<typeof meta>;

// 스토리북은 내보내는 이름의 영문 순서로 정렬하므로 이름 앞에 번호를 붙여 순서를 맞춘다.

export const Case01Empty: Story = {
  name: '01. 처음 화면',
};

export const Case02Typing: Story = {
  name: '02. 새 비밀번호 입력 중 (조건 일부 충족)',
  args: {
    initial: {
      form: {
        currentPassword: 'oldplanmate1',
        newPassword: 'planmate',
        confirmPassword: '',
      },
    },
  },
};

export const Case03Mismatch: Story = {
  name: '03. 비밀번호 확인 불일치',
  args: {
    initial: {
      form: { ...FILLED_FORM, confirmPassword: 'planmate3!' },
    },
  },
};

export const Case04Ready: Story = {
  name: '04. 입력 완료 (변경 가능)',
  args: { initial: { form: FILLED_FORM } },
};

export const Case05Visible: Story = {
  name: '05. 비밀번호 보이기',
  args: { initial: { form: FILLED_FORM, visible: true } },
};

export const Case06WrongCurrent: Story = {
  name: '06. 현재 비밀번호 오류',
  args: {
    initial: {
      form: FILLED_FORM,
      errors: { currentPassword: '현재 비밀번호가 맞지 않아요.' },
    },
  },
};

export const Case07FormError: Story = {
  name: '07. 변경 실패',
  args: {
    initial: {
      form: FILLED_FORM,
      errors: {
        form: '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.',
      },
    },
  },
};

export const Case08Submitting: Story = {
  name: '08. 변경 중',
  args: { initial: { form: FILLED_FORM, isSubmitting: true } },
};
