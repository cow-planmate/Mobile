import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import Check from 'lucide-react-native/dist/esm/icons/check';
import { Spinner } from '../../../components/common/LoadingSpinner';
import AuthFilledField, { filledInputStyle } from './AuthFilledField';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

import type { useRevealFocusedBlock } from '../hooks/useRevealFocusedBlock';

type Props = {
  email: string;
  code: string;
  emailError?: string;
  codeError?: string;
  emailRef: React.RefObject<TextInput | null>;
  codeRef: React.RefObject<TextInput | null>;
  isSending: boolean;
  isVerifying: boolean;
  isVerified: boolean;
  isExpired: boolean;
  /** 인증번호를 보낸 뒤에만 인증번호 칸을 보여 준다. */
  codeVisible: boolean;
  resendCooldown: number;
  /** 남은 시간 글자. 예: 4:58 */
  timeText: string;
  onChangeEmail: (email: string) => void;
  /** 숫자만 최대 6자리로 불린다. */
  onChangeCode: (code: string) => void;
  onSend: () => void;
  onEditEmail: () => void;
  onFocusField: (field: string | null) => void;
  /** 칸 아래 안내까지 보이게 미는 데 쓴다. useRevealFocusedBlock이 준다. */
  blockProps: ReturnType<typeof useRevealFocusedBlock>['blockProps'];
};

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

/**
 * 이메일과 인증번호 칸. 회원가입과 비밀번호 찾기가 같은 자리·같은 방식으로 쓴다.
 *
 * 인증번호 받기와 다음은 화면 아래 큰 버튼 하나가 맡고, 여기에는 이메일 수정과
 * 다시 받기처럼 가끔 쓰는 동작만 글자로 둔다.
 */
export default function EmailVerifyFields({
  email,
  code,
  emailError,
  codeError,
  emailRef,
  codeRef,
  isSending,
  isVerifying,
  isVerified,
  isExpired,
  codeVisible,
  resendCooldown,
  timeText,
  onChangeEmail,
  onChangeCode,
  onSend,
  onEditEmail,
  onFocusField,
  blockProps,
}: Props) {
  const emailLocked = codeVisible || isVerified;
  const resendDisabled = resendCooldown > 0 || isSending;

  return (
    <>
      <View {...blockProps('email')}>
        <AuthFilledField
          variant="underline"
          label="이메일"
          state={emailError ? 'error' : 'default'}
        >
          {emailLocked ? (
            <Text style={styles.value} numberOfLines={1}>
              {email}
            </Text>
          ) : (
            <TextInput
              ref={emailRef}
              style={filledInputStyle}
              placeholder="example@email.com"
              placeholderTextColor={AUTH_A.textMuted}
              value={email}
              onChangeText={onChangeEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="email"
              importantForAutofill="yes"
              returnKeyType="send"
              onSubmitEditing={onSend}
              editable={!isSending}
              onFocus={() => onFocusField('email')}
              onBlur={() => onFocusField(null)}
              accessibilityLabel="이메일"
            />
          )}
          {emailLocked && !isVerified && (
            <Touch
              style={styles.editButton}
              onPress={onEditEmail}
              accessibilityRole="button"
              accessibilityLabel="이메일 수정"
            >
              <Text style={styles.editText}>수정</Text>
            </Touch>
          )}
        </AuthFilledField>
        {!!emailError && <InlineError message={emailError} />}
      </View>

      {codeVisible && (
        <Animated.View
          {...blockProps('verificationCode')}
          entering={FadeInDown.duration(220)}
        >
          <AuthFilledField
            variant="underline"
            label="인증번호"
            state={codeError ? 'error' : isVerified ? 'ok' : 'default'}
          >
            <TextInput
              ref={codeRef}
              style={[filledInputStyle, styles.code]}
              placeholder="6자리 숫자"
              placeholderTextColor={AUTH_A.textMuted}
              // 세 자리씩 띄워 메일과 맞춰 보기 쉽게 한다.
              value={
                code.length > 3 ? `${code.slice(0, 3)} ${code.slice(3)}` : code
              }
              onChangeText={text =>
                onChangeCode(text.replace(/[^0-9]/g, '').slice(0, 6))
              }
              keyboardType="number-pad"
              maxLength={7}
              autoComplete="sms-otp"
              importantForAutofill="yes"
              editable={!isVerified && !isExpired && !isVerifying}
              onFocus={() => onFocusField('verificationCode')}
              onBlur={() => onFocusField(null)}
              accessibilityLabel="인증번호 6자리"
            />
            {isVerified ? (
              <Check size={sf(20)} color={AUTH_A.success} strokeWidth={2.4} />
            ) : isVerifying ? (
              <Spinner color={AUTH_A.primary} />
            ) : (
              <Text style={[styles.timer, isExpired && styles.timerOff]}>
                {timeText}
              </Text>
            )}
          </AuthFilledField>

          {!!codeError && <InlineError message={codeError} />}

          {isVerified ? (
            <Animated.Text
              style={styles.verifiedText}
              entering={FadeInDown.duration(160)}
              accessibilityLiveRegion="polite"
            >
              인증이 완료되었어요.
            </Animated.Text>
          ) : (
            <View style={styles.resendRow}>
              <Text style={styles.resendHint}>
                {isExpired
                  ? '인증 시간이 지났어요.'
                  : '메일을 받지 못하셨나요?'}
              </Text>
              {/* 시간이 지나면 아래 큰 버튼이 다시 받기를 맡는다. */}
              {!isExpired && (
                <Touch
                  onPress={onSend}
                  disabled={resendDisabled}
                  style={styles.resendButton}
                  accessibilityRole="button"
                  accessibilityLabel="인증번호 다시 받기"
                  accessibilityState={{ disabled: resendDisabled }}
                >
                  <Text
                    style={[
                      styles.resendText,
                      resendDisabled && styles.resendTextOff,
                    ]}
                  >
                    {isSending
                      ? '보내는 중…'
                      : resendCooldown > 0
                      ? `다시 받기 (${resendCooldown}초)`
                      : '인증번호 다시 받기'}
                  </Text>
                </Touch>
              )}
            </View>
          )}
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  value: {
    flex: 1,
    minWidth: 0,
    fontSize: sp(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.text,
    includeFontPadding: false,
  },
  code: { fontVariant: ['tabular-nums'] },
  editButton: {
    minWidth: sf(44),
    minHeight: sf(44),
    paddingHorizontal: sf(4),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  editText: {
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
  },
  timer: {
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.primary,
    fontVariant: ['tabular-nums'],
  },
  timerOff: { color: AUTH_A.textMuted },
  verifiedText: {
    marginTop: sf(8),
    marginHorizontal: sf(2),
    fontSize: sp(13),
    lineHeight: sp(18),
    fontFamily: FONTS.semibold,
    color: AUTH_A.success,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: sf(16),
  },
  resendHint: {
    fontSize: sp(13),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
  },
  resendButton: { minHeight: sf(44), justifyContent: 'center' },
  resendText: {
    fontSize: sp(13),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
    fontVariant: ['tabular-nums'],
  },
  resendTextOff: { color: AUTH_A.textMuted },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: sf(6),
    marginTop: sf(8),
    paddingHorizontal: sf(2),
  },
  errorIcon: { marginTop: sf(2) },
  errorText: {
    flex: 1,
    color: AUTH_A.error,
    fontSize: sp(13),
    fontFamily: FONTS.medium,
    lineHeight: sp(18),
  },
});
