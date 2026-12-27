import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import EyeOff from 'lucide-react-native/dist/esm/icons/eye-off';
import PopupModal from '../../../components/common/PopupModal';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';
import { AUTH_A, FONTS } from '../authTokens';
import AuthFilledField, { filledInputStyle } from './AuthFilledField';
import AuthRule from './AuthRule';
import {
  PASSWORD_MAX_LENGTH,
  getPasswordRequirements,
} from '../../../utils/passwordPolicy';
import { useSubmitLock } from '../../../hooks/useSubmitLock';

type UpdatePasswordModalProps = {
  visible: boolean;
  onClose: () => void;

  onConfirm: (current: string, newPass: string) => void | Promise<void>;
};

const PasswordInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  invalid = false,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  invalid?: boolean;
}) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <AuthFilledField label={label} state={invalid ? 'error' : 'default'}>
      <TextInput
        style={filledInputStyle}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={AUTH_A.textMuted}
        secureTextEntry={!isPasswordVisible}
        maxLength={PASSWORD_MAX_LENGTH}
        accessibilityLabel={label}
      />
      <TouchableOpacity
        style={styles.eyeButton}
        onPress={() => setIsPasswordVisible(!isPasswordVisible)}
        accessibilityRole="button"
        accessibilityLabel={
          isPasswordVisible ? '비밀번호 가리기' : '비밀번호 보기'
        }
      >
        {isPasswordVisible ? (
          <EyeOff size={normalize(20)} color={AUTH_A.eye} />
        ) : (
          <Eye size={normalize(20)} color={AUTH_A.eye} />
        )}
      </TouchableOpacity>
    </AuthFilledField>
  );
};

export default function UpdatePasswordModal({
  visible,
  onClose,
  onConfirm,
}: UpdatePasswordModalProps) {
  const { showAlert } = useAlert();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { isSubmitting, runExclusive } = useSubmitLock();
  const requirements = getPasswordRequirements(newPassword);
  const canSubmit =
    !!currentPassword &&
    requirements.hasMinLength &&
    requirements.hasCombination &&
    newPassword !== currentPassword &&
    newPassword === confirmPassword;

  const handleConfirm = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showAlert({ title: '빈칸을 모두 채워 주세요' });
      return;
    }

    const { hasMinLength, hasCombination } =
      getPasswordRequirements(newPassword);
    if (!hasMinLength || !hasCombination) {
      showAlert({
        title: '새 비밀번호를 다시 정해 주세요',
        message: '8자 이상이고 영문·숫자·특수문자를 포함해야 해요.',
      });
      return;
    }
    if (newPassword === currentPassword) {
      showAlert({
        title: '다른 비밀번호를 입력해 주세요',
        message: '지금 쓰는 비밀번호와 같아요.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showAlert({
        title: '새 비밀번호가 서로 달라요',
        message: '같은 비밀번호를 두 번 입력해 주세요.',
      });
      return;
    }

    return runExclusive(async () => {
      try {
        await onConfirm(currentPassword, newPassword);
        handleClose();
      } catch (_error) {
        return;
      }
    });
  };

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <PopupModal
      visible={visible}
      title="비밀번호 변경"
      avoidKeyboard
      onClose={handleClose}
      footer={
        <View style={styles.footerActions}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleClose}
            disabled={isSubmitting}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.confirmButton,
              (!canSubmit || isSubmitting) && styles.confirmButtonOff,
            ]}
            onPress={handleConfirm}
            disabled={isSubmitting || !canSubmit}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="비밀번호 변경"
            accessibilityState={{ disabled: isSubmitting || !canSubmit }}
          >
            <Text style={styles.confirmText}>
              {isSubmitting ? '변경 중…' : '비밀번호 변경 완료'}
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      <EdgeScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        <PasswordInput
          label="현재 비밀번호"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder="현재 비밀번호 입력"
        />
        <PasswordInput
          label="새 비밀번호"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="새로운 비밀번호 입력"
        />
        <View style={styles.requirements}>
          <AuthRule met={requirements.hasMinLength} label="최소 8자" />
          <AuthRule
            met={requirements.hasCombination}
            label="영문, 숫자, 특수문자 3가지 조합"
          />
        </View>
        <PasswordInput
          label="비밀번호 재입력"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="비밀번호 다시 입력"
          invalid={!!confirmPassword && confirmPassword !== newPassword}
        />
        {!!confirmPassword && confirmPassword !== newPassword && (
          <Text style={styles.mismatch}>비밀번호가 일치하지 않습니다.</Text>
        )}
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(4),
    gap: normalize(16),
  },
  eyeButton: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerActions: { flexDirection: 'row', gap: normalize(8) },
  confirmButton: {
    flex: 1,
    height: normalize(52),
    borderRadius: normalize(12),
    backgroundColor: AUTH_A.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonOff: { opacity: 0.45 },
  confirmText: {
    fontSize: normalize(17),
    fontFamily: FONTS.bold,
    color: AUTH_A.white,
    letterSpacing: -0.3,
  },
  cancelButton: {
    paddingHorizontal: normalize(22),
    height: normalize(52),
    borderRadius: normalize(12),
    backgroundColor: AUTH_A.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: normalize(17),
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
  },
  // 조건 줄은 입력칸 바로 아래에 붙여 어느 칸의 조건인지 바로 보인다.
  requirements: {
    gap: normalize(6),
    marginTop: -normalize(6),
    marginHorizontal: normalize(2),
  },
  mismatch: { fontSize: normalize(13), color: AUTH_A.error },
});
