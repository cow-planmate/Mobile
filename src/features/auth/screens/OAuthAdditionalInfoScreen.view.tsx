import React, { useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import { styles } from './OAuthAdditionalInfoScreen.styles';
import { AUTH_A } from '../authTokens';
import { sf } from '../../../utils/normalize';
import { keepWords } from '../../../utils/keepWords';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AgreementField from '../components/AgreementField';
import GenderButtons from '../components/GenderButtons';
import AuthPrimaryButton from '../components/AuthPrimaryButton';
import AuthFilledField, {
  FilledFieldState,
} from '../components/AuthFilledField';
import {
  birthdateFromInput,
  formatBirthdateInput,
} from '../../../utils/birthdate';
import { useRevealFocusedBlock } from '../hooks/useRevealFocusedBlock';

export type OAuthGender = '' | 'male' | 'female';

export interface OAuthAdditionalInfoErrors {
  email?: string;
  birthdate?: string;
  gender?: string;
  agreement?: string;
  form?: string;
}

export interface OAuthAdditionalInfoForm {
  email: string;

  birthdate: string;
  gender: OAuthGender;
}

interface OAuthAdditionalInfoScreenViewProps {
  needEmail: boolean;
  form: OAuthAdditionalInfoForm;
  errors: OAuthAdditionalInfoErrors;
  isSubmitting: boolean;
  isCompleteEnabled: boolean;
  isAgreed: boolean;
  onChangeAgreement: (agreed: boolean) => void;
  focusedField: string | null;
  onChange: (field: keyof OAuthAdditionalInfoForm, value: string) => void;
  onComplete: () => void;
  onBack: () => void;
  setFocusedField: (field: string | null) => void;
}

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

export const OAuthAdditionalInfoScreenView = ({
  needEmail,
  form,
  errors,
  isSubmitting,
  isCompleteEnabled,
  isAgreed,
  onChangeAgreement,
  focusedField,
  onChange,
  onComplete,
  onBack,
  setFocusedField,
}: OAuthAdditionalInfoScreenViewProps) => {
  const insets = useSafeAreaInsets();
  const { scrollProps, blockProps } = useRevealFocusedBlock(focusedField);
  const birthdateRef = useRef<TextInput>(null);
  // 점이 들어간 글자(2000.05.15)로 보여 주고, 폼에는 8자리가 차면 2000-05-15로 넣는다.
  const [birthdateText, setBirthdateText] = useState(
    form.birthdate.replace(/-/g, '.'),
  );
  const fieldState = (invalid: boolean): FilledFieldState =>
    invalid ? 'error' : 'default';

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: sf(40) + insets.top }]}>
        <Touch
          style={styles.headerBackButton}
          onPress={onBack}
          disabled={isSubmitting}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          accessibilityState={{ disabled: isSubmitting }}
        >
          <ChevronLeft size={sf(24)} color={AUTH_A.text} />
        </Touch>
      </View>

      <ScrollView
        {...scrollProps}
        style={styles.flex1}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>추가 정보 입력</Text>
        <Text style={styles.description}>
          {keepWords('서비스 이용을 위해 몇 가지만 더 알려 주세요.')}
        </Text>

        <View style={styles.card}>
          {needEmail && (
            <View {...blockProps('email')}>
              <AuthFilledField
                variant="underline"
                label="이메일"
                state={fieldState(!!errors.email)}
              >
                <TextInput
                  style={styles.authInput}
                  placeholder="example@email.com"
                  placeholderTextColor={AUTH_A.textMuted}
                  value={form.email}
                  onChangeText={value => onChange('email', value)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="email"
                  importantForAutofill="yes"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => birthdateRef.current?.focus()}
                  editable={!isSubmitting}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  accessibilityLabel="이메일"
                />
              </AuthFilledField>
              {!!errors.email && <InlineError message={errors.email} />}
            </View>
          )}

          <View {...blockProps('birthdate')}>
            <AuthFilledField
              variant="underline"
              label="생년월일"
              state={fieldState(!!errors.birthdate)}
            >
              <TextInput
                ref={birthdateRef}
                style={styles.authInput}
                placeholder="2000.01.15"
                placeholderTextColor={AUTH_A.textMuted}
                value={birthdateText}
                onChangeText={value => {
                  const text = formatBirthdateInput(value);
                  setBirthdateText(text);
                  onChange('birthdate', birthdateFromInput(text));
                }}
                keyboardType="number-pad"
                maxLength={10}
                editable={!isSubmitting}
                onFocus={() => setFocusedField('birthdate')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="생년월일"
              />
            </AuthFilledField>
            {!!errors.birthdate && <InlineError message={errors.birthdate} />}
          </View>

          <View>
            <Text style={styles.groupLabel}>성별</Text>
            <GenderButtons
              value={form.gender}
              onChange={value => onChange('gender', value)}
              invalid={!!errors.gender}
              disabled={isSubmitting}
            />
            {!!errors.gender && <InlineError message={errors.gender} />}
          </View>

          <View>
            <AgreementField
              checked={isAgreed}
              onChange={onChangeAgreement}
              collectedItems="이메일, 닉네임, 생년월일, 성별"
              error={errors.agreement}
              disabled={isSubmitting}
            />
            {!!errors.form && <InlineError message={errors.form} />}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: sf(24) + insets.bottom }]}>
        <AuthPrimaryButton
          label="가입하기"
          onPress={onComplete}
          loading={isSubmitting}
          loadingLabel="가입 중…"
          muted={!isCompleteEnabled}
          disabled={isSubmitting}
        />
      </View>

    </View>
  );
};

export default OAuthAdditionalInfoScreenView;
