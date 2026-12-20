import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import EyeOff from 'lucide-react-native/dist/esm/icons/eye-off';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import { styles } from './LoginScreen.styles';
import { AUTH_A } from '../authTokens';
import { sf } from '../../../utils/normalize';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { revealStep } from '../motion';
import PressableScale from '../components/PressableScale';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import AuthFilledField, {
  FilledFieldState,
} from '../components/AuthFilledField';
import FormErrorBanner from '../components/FormErrorBanner';
import SnsLoginModal from '../components/SnsLoginModal';
import GoogleIcon from '../components/GoogleIcon';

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

export interface LoginErrors {
  email?: string;
  password?: string;

  form?: string;
}

export interface LoginScreenViewProps {
  form: { email: string; password: string };
  errors: LoginErrors;

  focusSeq: number;
  isLoading: boolean;
  focused: string | null;
  onChange: (key: 'email' | 'password', value: string) => void;
  onLogin: () => void;
  onFocus: (key: string) => void;
  onBlur: () => void;
  onNavigateToSignup: () => void;
  onNavigateToForgotPassword: () => void;
  onBack: () => void;
  onGoogleLogin: () => void;

  lastLoginMethod: 'email' | 'google' | null;
  snsAuthUrl: string | null;
  onSnsClose: () => void;
  onSnsNavigationStateChange: (navState: any) => void;
  onSnsShouldStartLoad?: (request: { url: string }) => boolean;
}

export const LoginScreenView = ({
  form,
  errors,
  focusSeq,
  isLoading,
  onChange,
  onLogin,
  onFocus,
  onBlur,
  onNavigateToSignup,
  onNavigateToForgotPassword,
  onBack,
  onGoogleLogin,
  lastLoginMethod,
  snsAuthUrl,
  onSnsClose,
  onSnsNavigationStateChange,
  onSnsShouldStartLoad,
}: LoginScreenViewProps) => {
  const insets = useSafeAreaInsets();
  const [isPasswordVisible, setPasswordVisible] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    if (focusSeq === 0) return;
    if (errors.email) emailRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSeq]);

  const fieldState = (invalid: boolean): FilledFieldState =>
    invalid ? 'error' : 'default';

  const socialOptions = useMemo(
    () => [
      {
        method: 'google' as const,
        label: 'Google 로그인',
        icon: <GoogleIcon size={20} />,
        onPress: onGoogleLogin,
      },
    ],
    [onGoogleLogin],
  );

  const emailState = fieldState(!!errors.email);
  const passwordState = fieldState(!!errors.password);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: sf(40) + insets.top,
            paddingBottom: sf(32) + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Pressable
          style={styles.backButton}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
        >
          <ChevronLeft size={sf(24)} color={AUTH_A.text} />
        </Pressable>

        <Animated.Text style={styles.title} entering={revealStep(0)}>
          로그인
        </Animated.Text>

        <Animated.View entering={revealStep(1)}>
          {!!errors.form && <FormErrorBanner message={errors.form} />}

          <View style={[styles.card, styles.form]}>
            <View>
              <AuthFilledField label="이메일" state={emailState}>
                <TextInput
                  ref={emailRef}
                  style={styles.input}
                  placeholder="example@email.com"
                  value={form.email}
                  onChangeText={text => onChange('email', text)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="email"
                  importantForAutofill="yes"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  onFocus={() => onFocus('email')}
                  onBlur={onBlur}
                  editable={!isLoading}
                  placeholderTextColor={AUTH_A.textMuted}
                  accessibilityLabel="이메일"
                />
              </AuthFilledField>
              {!!errors.email && <InlineError message={errors.email} />}
            </View>

            <View>
              <AuthFilledField label="비밀번호" state={passwordState}>
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  placeholder="비밀번호 입력"
                  value={form.password}
                  onChangeText={text => onChange('password', text)}
                  secureTextEntry={!isPasswordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  importantForAutofill="yes"
                  returnKeyType="go"
                  onSubmitEditing={onLogin}
                  onFocus={() => onFocus('password')}
                  onBlur={onBlur}
                  editable={!isLoading}
                  placeholderTextColor={AUTH_A.textMuted}
                  accessibilityLabel="비밀번호"
                />
                <Pressable
                  style={styles.eyeButton}
                  onPress={() => setPasswordVisible(v => !v)}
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
              {!!errors.password && <InlineError message={errors.password} />}
            </View>
          </View>

          <View style={styles.submitButtonWrapper}>
            {lastLoginMethod === 'email' && (
              <View style={styles.lastUsedTooltip}>
                <Text style={styles.lastUsedTooltipText}>최근 로그인</Text>
              </View>
            )}
            <AuthPrimaryButton
              label="로그인"
              onPress={onLogin}
              loading={isLoading}
              muted={!form.email || !form.password}
            />
          </View>
          <View style={styles.fieldAssistRow}>
            <Pressable
              style={styles.forgotButton}
              onPress={onNavigateToForgotPassword}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityState={{ disabled: isLoading }}
            >
              <Text style={styles.forgotText}>비밀번호를 잊으셨나요?</Text>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={revealStep(2)} style={styles.bottomArea}>
          <View style={styles.socialContainer}>
            <View style={styles.socialTitleRow}>
              <View style={styles.socialLine} />
              <Text style={styles.socialTitle}>소셜 계정으로 로그인</Text>
              <View style={styles.socialLine} />
            </View>
            <View style={styles.socialButtons}>
              {socialOptions.map(option => {
                const isLastUsed = lastLoginMethod === option.method;
                return (
                  <View key={option.method} style={styles.socialButtonWrapper}>
                    {isLastUsed && (
                      <View style={styles.lastUsedTooltip}>
                        <Text style={styles.lastUsedTooltipText}>
                          최근 로그인
                        </Text>
                      </View>
                    )}
                    <PressableScale
                      style={styles.socialButton}
                      baseColor={AUTH_A.white}
                      pressedColor={AUTH_A.white}
                      scaleTo={0.98}
                      onPress={option.onPress}
                      disabled={isLoading}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isLastUsed
                          ? `${option.label}, 최근 사용한 로그인 수단`
                          : option.label
                      }
                    >
                      {option.icon}
                      <Text style={styles.socialButtonText}>
                        {option.label}
                      </Text>
                    </PressableScale>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.signupRow}>
            <Text style={styles.signupHint}>계정이 없으신가요?</Text>
            <Pressable
              style={styles.signupButton}
              onPress={onNavigateToSignup}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="회원가입"
              accessibilityState={{ disabled: isLoading }}
            >
              <Text style={styles.signupButtonText}>회원가입</Text>
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>

      <SnsLoginModal
        url={snsAuthUrl}
        onClose={onSnsClose}
        onNavigationStateChange={onSnsNavigationStateChange}
        onShouldStartLoadWithRequest={onSnsShouldStartLoad}
      />
    </View>
  );
};
