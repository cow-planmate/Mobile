import React, { useEffect, useRef } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  FadeInRight,
  FadeInLeft,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import Check from 'lucide-react-native/dist/esm/icons/check';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import Mail from 'lucide-react-native/dist/esm/icons/mail';
import XCircle from 'lucide-react-native/dist/esm/icons/circle-x';
import Loader from 'lucide-react-native/dist/esm/icons/loader';
import { styles } from './ForgotPasswordScreen.styles';
import { AUTH_A } from '../authTokens';
import { sf } from '../../../utils/normalize';
import { keepWords } from '../../../utils/keepWords';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from '../components/PressableScale';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import AuthFilledField, {
  FilledFieldState,
} from '../components/AuthFilledField';
import AuthProgressBar from '../components/AuthProgressBar';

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

export interface ForgotPasswordErrors {
  email?: string;
  verificationCode?: string;
  form?: string;
}

export type TempPasswordStatus = 'idle' | 'sending' | 'sent' | 'failed';

export interface ForgotPasswordScreenViewProps {
  step: number;
  totalSteps: number;
  email: string;
  verificationCode: string;
  errors: ForgotPasswordErrors;
  focusSeq: number;
  isSendingEmail: boolean;
  isVerifying: boolean;
  isEmailFormatValid: boolean;
  showVerificationInput: boolean;
  isEmailVerified: boolean;
  isCodeExpired: boolean;
  resendCooldown: number;
  focusedField: string | null;
  timeLeft: number;
  tempPasswordStatus: TempPasswordStatus;
  onEmailChange: (email: string) => void;
  onVerificationCodeChange: (code: string) => void;
  onSendVerificationEmail: () => void;
  onEditEmail: () => void;
  onRetryTempPassword: () => void;
  onGoToLogin: () => void;
  onPrevStep: () => void;
  setFocusedField: (field: string | null) => void;
  formatTime: (seconds: number) => string;
}

export const ForgotPasswordScreenView = ({
  step,
  totalSteps,
  email,
  verificationCode,
  errors,
  focusSeq,
  isSendingEmail,
  isVerifying,
  isEmailFormatValid,
  showVerificationInput,
  isEmailVerified,
  isCodeExpired,
  resendCooldown,
  timeLeft,
  tempPasswordStatus,
  onEmailChange,
  onVerificationCodeChange,
  onSendVerificationEmail,
  onEditEmail,
  onRetryTempPassword,
  onGoToLogin,
  onPrevStep,
  setFocusedField,
  formatTime,
}: ForgotPasswordScreenViewProps) => {
  const insets = useSafeAreaInsets();
  const emailRef = useRef<TextInput>(null);
  const codeRef = useRef<TextInput>(null);

  const prevStepRef = useRef(step);
  const goingForward = step >= prevStepRef.current;
  useEffect(() => {
    prevStepRef.current = step;
  }, [step]);

  useEffect(() => {
    if (focusSeq === 0) return;
    const id = setTimeout(() => {
      if (errors.email) return emailRef.current?.focus();
      if (errors.verificationCode) return codeRef.current?.focus();
      if (step === 1) {
        return showVerificationInput && !isEmailVerified
          ? codeRef.current?.focus()
          : emailRef.current?.focus();
      }
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSeq]);

  const emailLocked = showVerificationInput || isEmailVerified;

  const emailState: FilledFieldState = errors.email ? 'error' : 'default';
  const codeState: FilledFieldState = errors.verificationCode
    ? 'error'
    : isEmailVerified
    ? 'ok'
    : 'default';

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: sf(40) + insets.top }]}>
        <Pressable
          style={styles.headerBackButton}
          onPress={onPrevStep}
          accessibilityRole="button"
          accessibilityLabel={step > 1 ? '이전 단계' : '뒤로 가기'}
        >
          <ChevronLeft size={sf(24)} color={AUTH_A.text} />
        </Pressable>

        <AuthProgressBar step={step} totalSteps={totalSteps} />

        <Text style={styles.progressCount}>
          {step} / {totalSteps}
        </Text>
      </View>

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          key={step}
          entering={(goingForward ? FadeInRight : FadeInLeft).duration(220)}
          exiting={(goingForward
            ? FadeOutLeft || FadeOut
            : FadeOutRight || FadeOut
          ).duration(180)}
        >
          {step === 1 && (
            <>
              <Text style={styles.title}>비밀번호 찾기</Text>
              <Text style={styles.description}>
                {keepWords('비밀번호를 재설정할 이메일을 입력해 주세요.')}
              </Text>

              <View style={[styles.card, styles.form]}>
                <View>
                  <AuthFilledField label="이메일" state={emailState}>
                    {emailLocked ? (
                      <Text style={styles.authValue} numberOfLines={1}>
                        {email}
                      </Text>
                    ) : (
                      <TextInput
                        ref={emailRef}
                        style={styles.authInput}
                        placeholder="example@email.com"
                        placeholderTextColor={AUTH_A.textMuted}
                        value={email}
                        onChangeText={onEmailChange}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        spellCheck={false}
                        autoComplete="email"
                        importantForAutofill="yes"
                        returnKeyType="send"
                        onSubmitEditing={onSendVerificationEmail}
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
                        onPress={onSendVerificationEmail}
                        disabled={!isEmailFormatValid || isSendingEmail}
                        accessibilityRole="button"
                        accessibilityLabel="인증번호 요청"
                      >
                        <Text
                          style={[
                            styles.inlineButtonText,
                            {
                              color:
                                !isEmailFormatValid || isSendingEmail
                                  ? AUTH_A.textMuted
                                  : AUTH_A.white,
                            },
                          ]}
                        >
                          {isSendingEmail ? '전송 중' : '인증요청'}
                        </Text>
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
                    <AuthFilledField label="인증번호" state={codeState}>
                      <TextInput
                        ref={codeRef}
                        style={[
                          styles.authInput,
                          { fontVariant: ['tabular-nums'] },
                        ]}
                        placeholder="6자리 숫자"
                        placeholderTextColor={AUTH_A.textMuted}
                        value={verificationCode}
                        onChangeText={onVerificationCodeChange}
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
                          <Loader size={sf(18)} color={AUTH_A.textMuted} />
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
                        style={styles.statusTextOk}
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
                          onPress={onSendVerificationEmail}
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
              </View>
            </>
          )}

          {step === 2 && (
            <View style={styles.resultContainer}>
              {tempPasswordStatus === 'sent' ? (
                <>
                  <View style={styles.resultIconWrap}>
                    <Mail size={sf(28)} color={AUTH_A.primary} />
                  </View>
                  <Text style={styles.resultTitle}>
                    임시 비밀번호를 보냈어요
                  </Text>
                  <Text style={styles.resultBody}>
                    <Text style={styles.resultBodyStrong}>{email}</Text>
                    {keepWords('로 임시 비밀번호를 보냈어요.')}
                    {'\n'}
                    {keepWords('메일함을 확인해 주세요.')}
                  </Text>
                  <View style={styles.resultNote}>
                    <Text style={styles.resultNoteText}>
                      {keepWords(
                        '로그인 후 마이페이지에서 꼭 비밀번호를 바꿔 주세요.',
                      )}
                    </Text>
                  </View>
                </>
              ) : tempPasswordStatus === 'failed' ? (
                <>
                  <View
                    style={[styles.resultIconWrap, styles.resultIconWrapError]}
                  >
                    <XCircle size={sf(28)} color={AUTH_A.error} />
                  </View>
                  <Text style={styles.resultTitle}>발송하지 못했어요</Text>
                  <Text style={styles.resultBody}>
                    {keepWords(errors.form ?? '잠시 후 다시 시도해 주세요.')}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.resultIconWrap}>
                    <Loader size={sf(28)} color={AUTH_A.primary} />
                  </View>
                  <Text style={styles.resultTitle}>
                    임시 비밀번호를 보내고 있어요
                  </Text>
                  <Text style={styles.resultBody}>
                    {keepWords('잠시만 기다려 주세요.')}
                  </Text>
                </>
              )}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {step === 2 && (
        <View
          style={[styles.footer, { paddingBottom: sf(24) + insets.bottom }]}
        >
          {tempPasswordStatus === 'sent' && (
            <AuthPrimaryButton
              label="로그인하러 가기"
              onPress={onGoToLogin}
              accessibilityLabel="로그인 화면으로 이동"
            />
          )}

          {tempPasswordStatus === 'failed' && (
            <AuthPrimaryButton
              label="다시 시도"
              onPress={onRetryTempPassword}
              accessibilityLabel="처음부터 다시 시도"
            />
          )}

          {tempPasswordStatus === 'sending' && (
            <AuthPrimaryButton
              label="발송 중"
              onPress={() => {}}
              loading
              disabled
              accessibilityLabel="임시 비밀번호 발송 중"
            />
          )}
        </View>
      )}
    </View>
  );
};
