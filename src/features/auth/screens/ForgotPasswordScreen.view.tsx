import React, { useEffect, useRef } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, {
  FadeOut,
  FadeInRight,
  FadeInLeft,
  FadeOutLeft,
  FadeOutRight,
} from 'react-native-reanimated';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import Mail from 'lucide-react-native/dist/esm/icons/mail';
import XCircle from 'lucide-react-native/dist/esm/icons/circle-x';
import { styles } from './ForgotPasswordScreen.styles';
import { AUTH_A } from '../authTokens';
import { sf } from '../../../utils/normalize';
import { keepWords } from '../../../utils/keepWords';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import EmailVerifyFields from '../components/EmailVerifyFields';
import { useRevealFocusedBlock } from '../hooks/useRevealFocusedBlock';
import { focusField } from '../utils/focusField';
import AuthProgressBar from '../components/AuthProgressBar';
import { Spinner } from '../../../components/common/LoadingSpinner';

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
  /** 1단계 아래 버튼. 인증번호를 보내거나, 인증이 끝났으면 다음으로 넘어간다. */
  onNextStep: () => void;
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
  onNextStep,
  onRetryTempPassword,
  onGoToLogin,
  onPrevStep,
  focusedField,
  setFocusedField,
  formatTime,
}: ForgotPasswordScreenViewProps) => {
  const insets = useSafeAreaInsets();
  const { scrollProps, blockProps } = useRevealFocusedBlock(focusedField);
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
      if (errors.email) return focusField(emailRef);
      if (errors.verificationCode) return focusField(codeRef);
      if (step === 1) {
        return showVerificationInput && !isEmailVerified
          ? focusField(codeRef)
          : focusField(emailRef);
      }
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSeq]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: sf(40) + insets.top }]}>
        <Touch
          style={styles.headerBackButton}
          onPress={onPrevStep}
          accessibilityRole="button"
          accessibilityLabel={step > 1 ? '이전 단계' : '뒤로 가기'}
        >
          <ChevronLeft size={sf(24)} color={AUTH_A.text} />
        </Touch>

        <AuthProgressBar step={step} totalSteps={totalSteps} />

        <Text style={styles.progressCount}>
          {step} / {totalSteps}
        </Text>
      </View>

      <ScrollView
        {...scrollProps}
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
                {keepWords(
                  showVerificationInput
                    ? '메일로 보낸 6자리 인증번호를 입력해 주세요.'
                    : '이메일을 인증하면 임시 비밀번호를 보내 드려요.',
                )}
              </Text>

              <View style={styles.form}>
                <EmailVerifyFields
                  email={email}
                  code={verificationCode}
                  emailError={errors.email}
                  codeError={errors.verificationCode}
                  emailRef={emailRef}
                  codeRef={codeRef}
                  isSending={isSendingEmail}
                  isVerifying={isVerifying}
                  isVerified={isEmailVerified}
                  isExpired={isCodeExpired}
                  codeVisible={showVerificationInput}
                  resendCooldown={resendCooldown}
                  timeText={formatTime(timeLeft)}
                  onChangeEmail={onEmailChange}
                  onChangeCode={onVerificationCodeChange}
                  onSend={onSendVerificationEmail}
                  onEditEmail={onEditEmail}
                  onFocusField={setFocusedField}
                  blockProps={blockProps}
                />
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
                  <Text style={styles.resultTitle}>보내지 못했어요</Text>
                  <Text style={styles.resultBody}>
                    {keepWords(errors.form ?? '잠시 후 다시 시도해 주세요.')}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.resultIconWrap}>
                    <View style={styles.resultSpinner}>
                      <Spinner size="large" color={AUTH_A.primary} />
                    </View>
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

      {step === 1 && (
        <View
          style={[styles.footer, { paddingBottom: sf(24) + insets.bottom }]}
        >
          <AuthPrimaryButton
            label={
              !showVerificationInput
                ? '인증번호 받기'
                : isCodeExpired
                ? '인증번호 다시 받기'
                : '다음'
            }
            onPress={onNextStep}
            loading={
              isVerifying ||
              (isSendingEmail && (!showVerificationInput || isCodeExpired))
            }
            loadingLabel={isSendingEmail ? '보내는 중…' : '확인 중…'}
            muted={
              showVerificationInput
                ? !isEmailVerified &&
                  !isCodeExpired &&
                  verificationCode.length !== 6
                : !isEmailFormatValid
            }
            disabled={isSendingEmail || isVerifying}
          />
        </View>
      )}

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
              label="보내는 중…"
              loadingLabel="보내는 중…"
              onPress={() => {}}
              loading
              disabled
              accessibilityLabel="임시 비밀번호 보내는 중"
            />
          )}
        </View>
      )}
    </View>
  );
};
