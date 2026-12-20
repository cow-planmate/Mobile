import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Animated, {
  FadeInDown,
  FadeOut,
  FadeInRight,
  FadeInLeft,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import EyeOff from 'lucide-react-native/dist/esm/icons/eye-off';
import Check from 'lucide-react-native/dist/esm/icons/check';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Loader from 'lucide-react-native/dist/esm/icons/loader';
import { styles } from './SignupScreen.styles';
import { AUTH_A } from '../authTokens';
import { sf } from '../../../utils/normalize';
import { keepWords } from '../../../utils/keepWords';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from '../components/PressableScale';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import AuthFilledField, {
  FilledFieldState,
} from '../components/AuthFilledField';
import AuthRule from '../components/AuthRule';
import AuthProgressBar from '../components/AuthProgressBar';
import ConsentDialog from '../components/ConsentDialog';
import { PASSWORD_MAX_LENGTH } from '../../../utils/passwordPolicy';
import { NICKNAME_MAX_LENGTH } from '../../../utils/nickname';
import { revealStep } from '../motion';
import {
  birthdateFromInput,
  formatBirthdateInput,
} from '../../../utils/birthdate';
import type { NicknameStatus } from './SignupScreen';

const InlineError = ({ message }: { message: string }) => (
  <Animated.View
    style={styles.errorRow}
    entering={FadeInDown.duration(180)}
    exiting={FadeOut.duration(120)}
    accessibilityLiveRegion="polite"
  >
    <AlertCircle size={sf(15)} color={AUTH_A.error} style={styles.errorIcon} />
    <Text style={styles.errorText}>{message}</Text>
  </Animated.View>
);

export interface SignupErrors {
  email?: string;
  verificationCode?: string;
  password?: string;
  confirmPassword?: string;
  nickname?: string;
  birthdate?: string;
  gender?: string;
  agreement?: string;
  form?: string;
}

export interface SignupScreenViewProps {
  step: number;
  totalSteps: number;
  form: any;
  errors: SignupErrors;
  focusSeq: number;
  isPasswordVisible: boolean;
  isConfirmPasswordVisible: boolean;
  isSendingEmail: boolean;
  isVerifying: boolean;
  isSubmitting: boolean;
  isEmailFormatValid: boolean;
  showVerificationInput: boolean;
  isEmailVerified: boolean;
  isCodeExpired: boolean;
  resendCooldown: number;
  nicknameStatus: NicknameStatus;
  focusedField: string | null;
  timeLeft: number;
  passwordRequirements: { hasMinLength: boolean; hasCombination: boolean };
  isPasswordMatch: boolean;
  isNextEnabled: boolean;
  isAgreed: boolean;
  onChangeAgreement: (agreed: boolean) => void;
  onChange: (name: string, value: string) => void;
  onSendEmail: () => void;
  onEditEmail: () => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  setFocusedField: (field: string | null) => void;
  setIsPasswordVisible: (visible: boolean | ((v: boolean) => boolean)) => void;
  setIsConfirmPasswordVisible: (
    visible: boolean | ((v: boolean) => boolean),
  ) => void;
  formatTime: (seconds: number) => string;
}

const STEP_TITLES = ['이메일 인증', '비밀번호 설정', '프로필 설정'];
const STEP_DESCRIPTIONS = [
  '로그인에 사용할 이메일을 인증해 주세요.',
  '안전하게 사용할 비밀번호를 설정해 주세요.',
  '프로필과 여행 맞춤 정보를 설정해 주세요.',
];

export const SignupScreenView = ({
  step,
  totalSteps,
  form,
  errors,
  focusSeq,
  isPasswordVisible,
  isConfirmPasswordVisible,
  isSendingEmail,
  isVerifying,
  isSubmitting,
  isEmailFormatValid,
  showVerificationInput,
  isEmailVerified,
  isCodeExpired,
  resendCooldown,
  nicknameStatus,
  timeLeft,
  passwordRequirements,
  isPasswordMatch,
  isNextEnabled,
  isAgreed,
  onChangeAgreement,
  onChange,
  onSendEmail,
  onEditEmail,
  onNextStep,
  onPrevStep,
  focusedField,
  setFocusedField,
  setIsPasswordVisible,
  setIsConfirmPasswordVisible,
  formatTime,
}: SignupScreenViewProps) => {
  const insets = useSafeAreaInsets();
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  // 생년월일은 점이 들어간 글자(2000.05.15)로 보여 주고, 폼에는 8자리가 차면 2000-05-15로 넣는다.
  const [birthdateText, setBirthdateText] = useState(
    form.birthdate ? form.birthdate.replace(/-/g, '.') : '',
  );
  const birthdateRef = useRef<TextInput>(null);

  const [screenHeight] = useState(() => Dimensions.get('window').height);

  const emailRef = useRef<TextInput>(null);
  const codeRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const nicknameRef = useRef<TextInput>(null);

  const prevStepRef = useRef(step);
  const goingForward = step >= prevStepRef.current;
  useEffect(() => {
    prevStepRef.current = step;
  }, [step]);

  const hasMountedRef = useRef(false);
  useEffect(() => {
    hasMountedRef.current = true;
  }, []);
  const stepEntering = hasMountedRef.current
    ? (goingForward ? FadeInRight : FadeInLeft).duration(220)
    : revealStep(1);

  const stepExiting = (
    goingForward ? FadeOutLeft || FadeOut : FadeOutRight || FadeOut
  ).duration(180);

  useEffect(() => {
    if (focusSeq === 0) return;
    const id = setTimeout(() => {
      if (errors.email) return emailRef.current?.focus();
      if (errors.verificationCode) return codeRef.current?.focus();
      if (errors.password) return passwordRef.current?.focus();
      if (errors.confirmPassword) return confirmRef.current?.focus();
      if (errors.nickname) return nicknameRef.current?.focus();

      if (step === 1) {
        return showVerificationInput && !isEmailVerified
          ? codeRef.current?.focus()
          : emailRef.current?.focus();
      }
      if (step === 2) return passwordRef.current?.focus();
      if (step === 3) return nicknameRef.current?.focus();
    }, 120);
    return () => clearTimeout(id);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSeq]);

  const emailLocked = showVerificationInput || isEmailVerified;
  const isBusy = isSendingEmail || isVerifying || isSubmitting;

  const fieldState = (invalid: boolean): FilledFieldState =>
    invalid ? 'error' : 'default';

  const codeState: FilledFieldState = errors.verificationCode
    ? 'error'
    : isEmailVerified
    ? 'ok'
    : 'default';

  const nicknameState: FilledFieldState =
    errors.nickname || nicknameStatus === 'taken'
      ? 'error'
      : nicknameStatus === 'available'
      ? 'ok'
      : 'default';

  const nicknameHint = () => {
    if (nicknameStatus === 'checking') {
      return (
        <View style={styles.checkingRow}>
          <Loader size={sf(14)} color={AUTH_A.textMuted} />
          <Text style={[styles.statusTextMuted, styles.checkingText]}>
            확인 중…
          </Text>
        </View>
      );
    }
    if (nicknameStatus === 'available') {
      return (
        <Animated.Text
          style={[styles.statusText, styles.statusTextOk]}
          entering={FadeInDown.duration(160)}
        >
          사용할 수 있는 닉네임이에요.
        </Animated.Text>
      );
    }
    if (nicknameStatus === 'taken') {
      return (
        <Animated.Text
          style={[styles.statusText, styles.statusTextError]}
          entering={FadeInDown.duration(160)}
        >
          이미 사용 중인 닉네임이에요.
        </Animated.Text>
      );
    }
    return null;
  };

  return (
    <View style={[styles.container, { height: screenHeight }]}>
      <Animated.View
        style={[styles.header, { paddingTop: sf(40) + insets.top }]}
        entering={revealStep(0)}
      >
        <Pressable
          style={styles.headerBackButton}
          onPress={onPrevStep}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel={step > 1 ? '이전 단계' : '뒤로 가기'}
          accessibilityState={{ disabled: isBusy }}
        >
          <ChevronLeft size={sf(24)} color={AUTH_A.text} />
        </Pressable>

        <AuthProgressBar step={step} totalSteps={totalSteps} />

        <Text style={styles.progressCount}>
          {step} / {totalSteps}
        </Text>
      </Animated.View>

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View key={step} entering={stepEntering} exiting={stepExiting}>
          <Text style={styles.title}>{STEP_TITLES[step - 1]}</Text>
          <Text style={styles.description}>{STEP_DESCRIPTIONS[step - 1]}</Text>

          <View style={styles.card}>
            {step === 1 && (
              <>
                <View>
                  <AuthFilledField
                    variant="underline"
                    label="이메일"
                    state={fieldState(!!errors.email)}
                  >
                    {emailLocked ? (
                      <Text style={styles.authValue} numberOfLines={1}>
                        {form.email}
                      </Text>
                    ) : (
                      <TextInput
                        ref={emailRef}
                        style={styles.authInput}
                        placeholder="example@email.com"
                        placeholderTextColor={AUTH_A.textMuted}
                        value={form.email}
                        onChangeText={v => onChange('email', v)}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        spellCheck={false}
                        autoComplete="email"
                        importantForAutofill="yes"
                        returnKeyType="send"
                        onSubmitEditing={onSendEmail}
                        editable={!isSendingEmail}
                        onFocus={() => setFocusedField('email')}
                        onBlur={() => setFocusedField(null)}
                        accessibilityLabel="이메일"
                      />
                    )}

                    {!emailLocked ? (
                      <PressableScale
                        style={[
                          styles.inlineButton,
                          {
                            backgroundColor:
                              !isEmailFormatValid || isSendingEmail
                                ? AUTH_A.line
                                : AUTH_A.primary,
                          },
                        ]}
                        baseColor={
                          !isEmailFormatValid || isSendingEmail
                            ? AUTH_A.line
                            : AUTH_A.primary
                        }
                        pressedColor={
                          !isEmailFormatValid || isSendingEmail
                            ? AUTH_A.line
                            : AUTH_A.primary
                        }
                        scaleTo={0.95}
                        onPress={onSendEmail}
                        disabled={!isEmailFormatValid || isSendingEmail}
                        accessibilityRole="button"
                        accessibilityLabel="인증번호 요청"
                        hitSlop={{ top: 4, bottom: 4 }}
                      >
                        {isSendingEmail ? (
                          <Spinner
                            color={AUTH_A.textMuted}
                            trackColor="transparent"
                          />
                        ) : (
                          <Text
                            style={[
                              styles.inlineButtonText,
                              {
                                color: isEmailFormatValid
                                  ? AUTH_A.white
                                  : AUTH_A.textMuted,
                              },
                            ]}
                          >
                            인증번호 받기
                          </Text>
                        )}
                      </PressableScale>
                    ) : (
                      !isEmailVerified && (
                        <PressableScale
                          style={[
                            styles.inlineButton,
                            { backgroundColor: AUTH_A.white },
                          ]}
                          baseColor={AUTH_A.white}
                          pressedColor={AUTH_A.white}
                          scaleTo={0.95}
                          onPress={onEditEmail}
                          accessibilityRole="button"
                          accessibilityLabel="이메일 수정"
                          hitSlop={{ top: 4, bottom: 4 }}
                        >
                          <Text
                            style={[
                              styles.inlineButtonText,
                              { color: AUTH_A.text },
                            ]}
                          >
                            수정
                          </Text>
                        </PressableScale>
                      )
                    )}
                  </AuthFilledField>
                  {!!errors.email && <InlineError message={errors.email} />}
                </View>

                {showVerificationInput && (
                  <Animated.View entering={FadeInDown.duration(220)}>
                    <AuthFilledField
                      variant="underline"
                      label="인증번호"
                      state={codeState}
                    >
                      <TextInput
                        ref={codeRef}
                        style={[
                          styles.authInput,
                          { fontVariant: ['tabular-nums'] },
                        ]}
                        placeholder="6자리 숫자"
                        placeholderTextColor={AUTH_A.textMuted}
                        value={form.verificationCode}
                        onChangeText={v =>
                          onChange('verificationCode', v.replace(/[^0-9]/g, ''))
                        }
                        keyboardType="number-pad"
                        maxLength={6}
                        autoComplete="sms-otp"
                        importantForAutofill="yes"
                        editable={
                          !isEmailVerified && !isCodeExpired && !isVerifying
                        }
                        onFocus={() => setFocusedField('verificationCode')}
                        onBlur={() => setFocusedField(null)}
                        accessibilityLabel="인증번호 6자리"
                      />
                      {isVerifying ? (
                        <View style={styles.verifiedMark}>
                          <Spinner color={AUTH_A.primary} />
                        </View>
                      ) : isEmailVerified ? (
                        <View style={styles.verifiedMark}>
                          <Check
                            size={sf(20)}
                            color={AUTH_A.primary}
                            strokeWidth={2.4}
                          />
                        </View>
                      ) : (
                        <Text style={styles.timerText}>
                          {formatTime(timeLeft)}
                        </Text>
                      )}
                    </AuthFilledField>

                    {!!errors.verificationCode && (
                      <InlineError message={errors.verificationCode} />
                    )}

                    {isEmailVerified ? (
                      <Animated.Text
                        style={[styles.statusText, styles.statusTextOk]}
                        entering={FadeInDown.duration(160)}
                      >
                        인증이 완료되었어요.
                      </Animated.Text>
                    ) : (
                      <View style={styles.resendRow}>
                        <Text style={styles.resendHint}>
                          {isCodeExpired
                            ? '인증 시간이 지났어요.'
                            : '메일이 오지 않았나요?'}
                        </Text>
                        <Pressable
                          onPress={onSendEmail}
                          disabled={resendCooldown > 0 || isSendingEmail}
                          style={styles.resendButton}
                          accessibilityRole="button"
                          accessibilityLabel="인증번호 다시 받기"
                          accessibilityState={{
                            disabled: resendCooldown > 0 || isSendingEmail,
                          }}
                        >
                          <Text
                            style={[
                              styles.resendButtonText,
                              resendCooldown > 0 &&
                                styles.resendButtonTextDisabled,
                            ]}
                          >
                            {resendCooldown > 0
                              ? `다시 받기 (${resendCooldown}초)`
                              : '다시 받기'}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </Animated.View>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <View>
                  <AuthFilledField
                    variant="underline"
                    label="비밀번호"
                    state={fieldState(!!errors.password)}
                  >
                    <TextInput
                      ref={passwordRef}
                      style={styles.authInput}
                      value={form.password}
                      onChangeText={v => onChange('password', v)}
                      secureTextEntry={!isPasswordVisible}
                      maxLength={PASSWORD_MAX_LENGTH}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password-new"
                      importantForAutofill="yes"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => confirmRef.current?.focus()}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      accessibilityLabel="비밀번호"
                    />
                    <Pressable
                      style={styles.eyeButton}
                      onPress={() => setIsPasswordVisible(v => !v)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isPasswordVisible ? '비밀번호 숨기기' : '비밀번호 표시'
                      }
                    >
                      {isPasswordVisible ? (
                        <EyeOff size={sf(20)} color={AUTH_A.eye} />
                      ) : (
                        <Eye size={sf(20)} color={AUTH_A.eye} />
                      )}
                    </Pressable>
                  </AuthFilledField>
                  {!!errors.password && (
                    <InlineError message={errors.password} />
                  )}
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
                </View>

                <View>
                  <AuthFilledField
                    variant="underline"
                    label="비밀번호 확인"
                    state={
                      errors.confirmPassword ||
                      (form.confirmPassword.length > 0 && !isPasswordMatch)
                        ? 'error'
                        : 'default'
                    }
                  >
                    <TextInput
                      ref={confirmRef}
                      style={styles.authInput}
                      value={form.confirmPassword}
                      onChangeText={v => onChange('confirmPassword', v)}
                      secureTextEntry={!isConfirmPasswordVisible}
                      maxLength={PASSWORD_MAX_LENGTH}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password-new"
                      importantForAutofill="yes"
                      returnKeyType="done"
                      onSubmitEditing={onNextStep}
                      onFocus={() => setFocusedField('confirmPassword')}
                      onBlur={() => setFocusedField(null)}
                      accessibilityLabel="비밀번호 확인"
                    />
                    <Pressable
                      style={styles.eyeButton}
                      onPress={() => setIsConfirmPasswordVisible(v => !v)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isConfirmPasswordVisible
                          ? '비밀번호 숨기기'
                          : '비밀번호 표시'
                      }
                    >
                      {isConfirmPasswordVisible ? (
                        <EyeOff size={sf(20)} color={AUTH_A.eye} />
                      ) : (
                        <Eye size={sf(20)} color={AUTH_A.eye} />
                      )}
                    </Pressable>
                  </AuthFilledField>
                  {!!errors.confirmPassword && (
                    <InlineError message={errors.confirmPassword} />
                  )}
                  <View style={styles.requirementsContainer}>
                    <AuthRule met={isPasswordMatch} label="비밀번호 일치" />
                  </View>
                </View>
              </>
            )}

            {step === 3 && (
              <>
                <View>
                  <AuthFilledField
                    variant="underline"
                    label="닉네임"
                    state={nicknameState}
                  >
                    <TextInput
                      ref={nicknameRef}
                      style={styles.authInput}
                      placeholder="플랜메이트"
                      placeholderTextColor={AUTH_A.textMuted}
                      value={form.nickname}
                      onChangeText={v => onChange('nickname', v)}
                      autoComplete="username"
                      importantForAutofill="yes"
                      returnKeyType="next"
                      onSubmitEditing={() => birthdateRef.current?.focus()}
                      maxLength={NICKNAME_MAX_LENGTH}
                      onFocus={() => setFocusedField('nickname')}
                      onBlur={() => setFocusedField(null)}
                      accessibilityLabel="닉네임"
                    />
                  </AuthFilledField>
                  {!!errors.nickname && (
                    <InlineError message={errors.nickname} />
                  )}
                  {!errors.nickname && nicknameHint()}
                </View>

                <View>
                  <AuthFilledField
                    variant="underline"
                    label="생년월일"
                    state={fieldState(!!errors.birthdate)}
                  >
                    <TextInput
                      ref={birthdateRef}
                      style={styles.authInput}
                      placeholder="예) 2000.01.15"
                      placeholderTextColor={AUTH_A.textMuted}
                      value={birthdateText}
                      onChangeText={v => {
                        const text = formatBirthdateInput(v);
                        setBirthdateText(text);
                        onChange('birthdate', birthdateFromInput(text));
                      }}
                      keyboardType="number-pad"
                      maxLength={10}
                      onFocus={() => setFocusedField('birthdate')}
                      onBlur={() => setFocusedField(null)}
                      editable={!isSubmitting}
                      accessibilityLabel="생년월일"
                    />
                  </AuthFilledField>
                  {!!errors.birthdate && (
                    <InlineError message={errors.birthdate} />
                  )}
                  {!errors.birthdate && focusedField === 'birthdate' && (
                    <Text style={[styles.statusText, styles.statusTextMuted]}>
                      숫자만 입력하면 점(.)이 자동으로 들어가요
                    </Text>
                  )}
                </View>

                <View>
                  <Text style={styles.groupLabel}>성별</Text>
                  <View style={styles.genderContainer}>
                    {(
                      [
                        { key: 'male', label: '남성' },
                        { key: 'female', label: '여성' },
                      ] as const
                    ).map(option => {
                      const selected = form.gender === option.key;
                      return (
                        <PressableScale
                          key={option.key}
                          style={[
                            styles.genderButton,
                            !!errors.gender && styles.genderButtonError,
                            {
                              backgroundColor: selected
                                ? AUTH_A.primary
                                : AUTH_A.fill,
                            },
                          ]}
                          baseColor={selected ? AUTH_A.primary : AUTH_A.fill}
                          pressedColor={selected ? AUTH_A.primary : AUTH_A.fill}
                          scaleTo={0.96}
                          onPress={() => onChange('gender', option.key)}
                          accessibilityRole="radio"
                          accessibilityState={{ selected }}
                          accessibilityLabel={option.label}
                        >
                          <Text
                            style={[
                              styles.genderButtonText,
                              selected && styles.genderButtonTextSelected,
                            ]}
                          >
                            {option.label}
                          </Text>
                        </PressableScale>
                      );
                    })}
                  </View>
                  {!!errors.gender && <InlineError message={errors.gender} />}
                </View>

                <View>
                  <View style={styles.agreementRow}>
                    <Pressable
                      testID="agreement-checkbox"
                      style={styles.checkboxHit}
                      onPress={() => onChangeAgreement(!isAgreed)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isAgreed }}
                      accessibilityLabel="개인정보 수집 및 이용 동의, 필수"
                    >
                      <View
                        style={[
                          styles.checkbox,
                          isAgreed && styles.checkboxActive,
                        ]}
                      >
                        {isAgreed && (
                          <Check
                            size={sf(14)}
                            color={AUTH_A.white}
                            strokeWidth={3}
                          />
                        )}
                      </View>
                      <Text style={styles.agreementText}>
                        <Text style={styles.requiredText}>(필수) </Text>
                        {keepWords('개인정보 수집 및 이용 동의')}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={styles.agreementViewButton}
                      onPress={() => setShowPrivacyModal(true)}
                      accessibilityRole="button"
                      accessibilityLabel="개인정보 수집 및 이용 약관 보기"
                    >
                      <Text style={styles.agreementViewText}>보기</Text>
                      <ChevronRight size={sf(14)} color={AUTH_A.textMuted} />
                    </Pressable>
                  </View>
                  {!!errors.agreement && (
                    <InlineError message={errors.agreement} />
                  )}
                  {!!errors.form && <InlineError message={errors.form} />}
                </View>
              </>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: sf(24) + insets.bottom }]}>
        {step === totalSteps && (
          <Text style={styles.footerHint}>
            닉네임, 생년월일, 성별을 정하고 동의하면 가입할 수 있어요
          </Text>
        )}
        <AuthPrimaryButton
          label={step === totalSteps ? '가입하기' : '다음'}
          onPress={onNextStep}
          loading={isSubmitting}
          muted={!isNextEnabled}
          disabled={isBusy}
        />
      </View>

      <ConsentDialog
        visible={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </View>
  );
};
