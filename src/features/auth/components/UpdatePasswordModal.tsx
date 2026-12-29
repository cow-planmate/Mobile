import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Check from 'lucide-react-native/dist/esm/icons/check';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import EyeOff from 'lucide-react-native/dist/esm/icons/eye-off';
import { Spinner } from '../../../components/common/LoadingSpinner';
import PopupModal from '../../../components/common/PopupModal';
import EdgeScrollView from '../../../components/ui/EdgeScrollView';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';
import { AUTH_A, FONTS } from '../authTokens';
import SheetField from './SheetField';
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
    <SheetField
      label={label}
      invalid={invalid}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      secureTextEntry={!isPasswordVisible}
      maxLength={PASSWORD_MAX_LENGTH}
      action={
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          accessibilityRole="button"
          accessibilityLabel={
            isPasswordVisible ? '비밀번호 가리기' : '비밀번호 보기'
          }
        >
          {isPasswordVisible ? (
            <EyeOff size={normalize(20)} color="#6B7280" />
          ) : (
            <Eye size={normalize(20)} color="#6B7280" />
          )}
        </TouchableOpacity>
      }
    />
  );
};

const Requirement = ({ met, label }: { met: boolean; label: string }) => (
  <View
    style={styles.requirement}
    accessible
    accessibilityLabel={`${label}, ${met ? '충족' : '미충족'}`}
  >
    <Check
      size={normalize(14)}
      color={met ? '#15803D' : '#9CA3AF'}
      strokeWidth={2.6}
    />
    <Text style={[styles.requirementText, met && styles.requirementMet]}>
      {label}
    </Text>
  </View>
);

export default function UpdatePasswordModal({
  visible,
  onClose,
  onConfirm,
}: UpdatePasswordModalProps) {
  const { showAlert } = useAlert();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const { isSubmitting, runExclusive } = useSubmitLock();
  const requirements = getPasswordRequirements(newPassword);
  const canSubmit =
    !!currentPassword &&
    requirements.hasMinLength &&
    requirements.hasCombination &&
    newPassword === confirmPassword;
  const isMismatch = !!confirmPassword && confirmPassword !== newPassword;
  const isOff = isSubmitting || !canSubmit;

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
      accessibilityLabel="비밀번호 변경"
      compactHeader
      avoidKeyboard
      footerDivider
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
            style={[styles.confirmButton, isOff && styles.confirmButtonOff]}
            onPress={handleConfirm}
            disabled={isOff}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="비밀번호 변경 완료"
            accessibilityState={{ disabled: isOff, busy: isSubmitting }}
          >
            {isSubmitting && <Spinner color="#4B5563" trackColor="#D1D5DB" />}
            <Text style={[styles.confirmText, isOff && styles.confirmTextOff]}>
              {isSubmitting ? '변경 중…' : '비밀번호 변경 완료'}
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      <EdgeScrollView
        ref={scrollRef}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        hideBottomEdge
      >
        <PasswordInput
          label="현재 비밀번호"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder="현재 비밀번호 입력"
        />
        <View>
          <PasswordInput
            label="새 비밀번호"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="새로운 비밀번호 입력"
          />
          <View style={styles.requirements}>
            <Requirement met={requirements.hasMinLength} label="최소 8자" />
            <Requirement
              met={requirements.hasCombination}
              label="영문, 숫자, 특수문자 3가지 조합"
            />
          </View>
        </View>
        <View>
          <PasswordInput
            label="비밀번호 재입력"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="비밀번호 다시 입력"
            invalid={isMismatch}
          />
          {isMismatch && (
            // 키보드가 열려 있으면 칸 아래가 가려지므로, 문구가 뜰 때 끝까지 올려 보여 준다.
            <View
              style={styles.mismatchRow}
              onLayout={() => scrollRef.current?.scrollToEnd()}
            >
              <AlertCircle
                size={normalize(14)}
                color={AUTH_A.error}
                strokeWidth={2}
              />
              <Text style={styles.mismatch} accessibilityRole="alert">
                비밀번호가 일치하지 않습니다.
              </Text>
            </View>
          )}
        </View>
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(18),
    gap: normalize(14),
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
    flexDirection: 'row',
    gap: normalize(8),
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: AUTH_A.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonOff: { backgroundColor: AUTH_A.line },
  confirmText: {
    fontSize: normalize(16),
    fontFamily: FONTS.bold,
    color: AUTH_A.white,
  },
  confirmTextOff: { color: AUTH_A.textStrong },
  cancelButton: {
    paddingHorizontal: normalize(24),
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: AUTH_A.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: normalize(16),
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
  },
  requirements: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: normalize(12),
    rowGap: normalize(4),
    marginTop: normalize(8),
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  requirementText: {
    fontSize: normalize(13),
    fontFamily: FONTS.medium,
    color: '#6B7280',
  },
  requirementMet: { color: '#15803D' },
  mismatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    marginTop: normalize(6),
  },
  mismatch: {
    flexShrink: 1,
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: FONTS.regular,
    color: AUTH_A.error,
  },
});
