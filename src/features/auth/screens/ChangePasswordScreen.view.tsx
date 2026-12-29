import React, { useRef } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import EyeOff from 'lucide-react-native/dist/esm/icons/eye-off';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import { styles } from './ChangePasswordScreen.styles';
import { AUTH_A } from '../authTokens';
import { normalize } from '../../../utils/normalize';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { PASSWORD_MAX_LENGTH } from '../../../utils/passwordPolicy';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import AuthFilledField, {
  FilledFieldState,
} from '../components/AuthFilledField';
import AuthRule from '../components/AuthRule';
import BackTopBar from '../../../components/common/BackTopBar';

export interface ChangePasswordErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  form?: string;
}

export interface ChangePasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface ChangePasswordScreenViewProps {
  form: ChangePasswordForm;
  errors: ChangePasswordErrors;
  passwordRequirements: { hasMinLength: boolean; hasCombination: boolean };
  isPasswordMatch: boolean;
  isSubmitting: boolean;
  isSubmitEnabled: boolean;
  focusedField: string | null;
  isCurrentVisible: boolean;
  isNewVisible: boolean;
  isConfirmVisible: boolean;
  onChange: (field: keyof ChangePasswordForm, value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  setFocusedField: (field: string | null) => void;
  setIsCurrentVisible: (visible: boolean) => void;
  setIsNewVisible: (visible: boolean) => void;
  setIsConfirmVisible: (visible: boolean) => void;
}

const InlineError = ({ message }: { message: string }) => (
  <Animated.View
    style={styles.errorRow}
    entering={FadeInDown.duration(180)}
    exiting={FadeOut.duration(120)}
    accessibilityLiveRegion="polite"
  >
    <AlertCircle
      size={normalize(15)}
      color={AUTH_A.error}
      style={styles.errorIcon}
    />
    <Text style={styles.errorText}>{message}</Text>
  </Animated.View>
);

export const ChangePasswordScreenView = ({
  form,
  errors,
  passwordRequirements,
  isPasswordMatch,
  isSubmitting,
  isSubmitEnabled,
  isCurrentVisible,
  isNewVisible,
  isConfirmVisible,
  onChange,
  onSubmit,
  onBack,
  setFocusedField,
  setIsCurrentVisible,
  setIsNewVisible,
  setIsConfirmVisible,
}: ChangePasswordScreenViewProps) => {
  const screenInsets = useScreenInsets(true);
  const newPasswordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const fieldState = (invalid: boolean): FilledFieldState =>
    invalid ? 'error' : 'default';

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: screenInsets.paddingBottom },
      ]}
    >
      <BackTopBar
        title="비밀번호 변경"
        onBack={onBack}
        backDisabled={isSubmitting}
        safeTop
      />

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.description}>
          현재 비밀번호를 확인한 뒤 새 비밀번호를 설정해 주세요.
        </Text>

        <View style={styles.form}>
          <View style={styles.card}>
            <AuthFilledField
              label="현재 비밀번호"
              state={fieldState(!!errors.currentPassword)}
            >
              <TextInput
                style={styles.input}
                placeholderTextColor={AUTH_A.textMuted}
                value={form.currentPassword}
                onChangeText={value => onChange('currentPassword', value)}
                secureTextEntry={!isCurrentVisible}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                returnKeyType="next"
                onSubmitEditing={() => newPasswordRef.current?.focus()}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('currentPassword')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="현재 비밀번호"
              />
              <Touch
                style={styles.eyeButton}
                onPress={() => setIsCurrentVisible(!isCurrentVisible)}
                accessibilityRole="button"
                accessibilityLabel={
                  isCurrentVisible
                    ? '현재 비밀번호 가리기'
                    : '현재 비밀번호 보기'
                }
              >
                {isCurrentVisible ? (
                  <EyeOff size={normalize(20)} color={AUTH_A.eye} />
                ) : (
                  <Eye size={normalize(20)} color={AUTH_A.eye} />
                )}
              </Touch>
            </AuthFilledField>
            {!!errors.currentPassword && (
              <InlineError message={errors.currentPassword} />
            )}
          </View>

          <View style={styles.card}>
            <View>
              <AuthFilledField
                label="새 비밀번호"
                state={fieldState(!!errors.newPassword)}
              >
                <TextInput
                  ref={newPasswordRef}
                  style={styles.input}
                  placeholder="8자 이상"
                  placeholderTextColor={AUTH_A.textMuted}
                  value={form.newPassword}
                  onChangeText={value => onChange('newPassword', value)}
                  secureTextEntry={!isNewVisible}
                  maxLength={PASSWORD_MAX_LENGTH}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  editable={!isSubmitting}
                  onFocus={() => setFocusedField('newPassword')}
                  onBlur={() => setFocusedField(null)}
                  accessibilityLabel="새 비밀번호"
                />
                <Touch
                  style={styles.eyeButton}
                  onPress={() => setIsNewVisible(!isNewVisible)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isNewVisible ? '새 비밀번호 가리기' : '새 비밀번호 보기'
                  }
                >
                  {isNewVisible ? (
                    <EyeOff size={normalize(20)} color={AUTH_A.eye} />
                  ) : (
                    <Eye size={normalize(20)} color={AUTH_A.eye} />
                  )}
                </Touch>
              </AuthFilledField>

              <View style={styles.requirementsContainer}>
                <AuthRule
                  met={passwordRequirements.hasMinLength}
                  label="8자 이상"
                />
                <AuthRule
                  met={passwordRequirements.hasCombination}
                  label="영문 · 숫자 · 특수문자 포함"
                />
              </View>

              {!!errors.newPassword && (
                <InlineError message={errors.newPassword} />
              )}
            </View>

            <View>
              <AuthFilledField
                label="새 비밀번호 확인"
                state={
                  errors.confirmPassword ||
                  (form.confirmPassword.length > 0 && !isPasswordMatch)
                    ? 'error'
                    : 'default'
                }
              >
                <TextInput
                  ref={confirmPasswordRef}
                  style={styles.input}
                  placeholder="다시 한 번 입력해 주세요"
                  placeholderTextColor={AUTH_A.textMuted}
                  value={form.confirmPassword}
                  onChangeText={value => onChange('confirmPassword', value)}
                  secureTextEntry={!isConfirmVisible}
                  maxLength={PASSWORD_MAX_LENGTH}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  returnKeyType="go"
                  onSubmitEditing={onSubmit}
                  editable={!isSubmitting}
                  onFocus={() => setFocusedField('confirmPassword')}
                  onBlur={() => setFocusedField(null)}
                  accessibilityLabel="새 비밀번호 확인"
                />
                <Touch
                  style={styles.eyeButton}
                  onPress={() => setIsConfirmVisible(!isConfirmVisible)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isConfirmVisible
                      ? '새 비밀번호 확인 가리기'
                      : '새 비밀번호 확인 보기'
                  }
                >
                  {isConfirmVisible ? (
                    <EyeOff size={normalize(20)} color={AUTH_A.eye} />
                  ) : (
                    <Eye size={normalize(20)} color={AUTH_A.eye} />
                  )}
                </Touch>
              </AuthFilledField>

              <View style={styles.requirementsContainer}>
                <AuthRule met={isPasswordMatch} label="비밀번호 일치" />
              </View>

              {!!errors.confirmPassword && (
                <InlineError message={errors.confirmPassword} />
              )}
            </View>
          </View>

          {!!errors.form && <InlineError message={errors.form} />}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <AuthPrimaryButton
          label="비밀번호 변경"
          onPress={onSubmit}
          loading={isSubmitting}
          muted={!isSubmitEnabled}
          disabled={isSubmitting}
        />
      </View>
    </View>
  );
};

export default ChangePasswordScreenView;
