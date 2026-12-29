import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import Check from 'lucide-react-native/dist/esm/icons/check';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import ConsentDialog from './ConsentDialog';
import { AUTH_A, FONTS } from '../authTokens';
import { keepWords } from '../../../utils/keepWords';
import { sf, sp } from '../../../utils/normalize';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** 동의 창에 보여 줄 수집 항목. 가입 방법마다 받는 정보가 다르다. */
  collectedItems: string;
  error?: string;
  disabled?: boolean;
};

/** 개인정보 수집·이용 동의 줄. 이메일 가입과 Google 가입이 함께 쓴다. */
export default function AgreementField({
  checked,
  onChange,
  collectedItems,
  error,
  disabled = false,
}: Props) {
  const [dialogVisible, setDialogVisible] = useState(false);

  return (
    <>
      <View style={styles.row}>
        <Touch
          testID="agreement-checkbox"
          style={styles.checkboxHit}
          onPress={() => onChange(!checked)}
          disabled={disabled}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled }}
          accessibilityLabel="개인정보 수집 및 이용 동의, 필수"
        >
          <View style={[styles.checkbox, checked && styles.checkboxActive]}>
            {checked && (
              <Check size={sf(14)} color={AUTH_A.white} strokeWidth={3} />
            )}
          </View>
          <Text style={styles.text}>
            <Text style={styles.required}>(필수) </Text>
            {keepWords('개인정보 수집 및 이용 동의')}
          </Text>
        </Touch>

        <Touch
          style={styles.viewButton}
          onPress={() => setDialogVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="개인정보 수집 및 이용 약관 보기"
        >
          <Text style={styles.viewText}>보기</Text>
          <ChevronRight size={sf(14)} color={AUTH_A.textMuted} />
        </Touch>
      </View>

      {!!error && (
        <Animated.View
          style={styles.errorRow}
          entering={FadeInDown.duration(180)}
          exiting={FadeOut.duration(120)}
          accessibilityLiveRegion="polite"
        >
          <AlertCircle
            size={sf(15)}
            color={AUTH_A.error}
            style={styles.errorIcon}
          />
          <Text style={styles.errorText}>{error}</Text>
        </Animated.View>
      )}

      <ConsentDialog
        visible={dialogVisible}
        collectedItems={collectedItems}
        onClose={() => setDialogVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
    minHeight: sf(48),
  },
  checkboxHit: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(10),
    minHeight: sf(48),
  },
  checkbox: {
    width: sf(22),
    height: sf(22),
    borderRadius: sf(6),
    borderWidth: 2,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.white,
  },
  checkboxActive: {
    backgroundColor: AUTH_A.primary,
    borderColor: AUTH_A.primary,
  },
  text: {
    flex: 1,
    fontSize: sp(15),
    fontFamily: FONTS.medium,
    color: AUTH_A.text,
  },
  required: {
    color: AUTH_A.primary,
    fontFamily: FONTS.bold,
  },
  viewButton: {
    minHeight: sf(48),
    paddingLeft: sf(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(2),
    justifyContent: 'center',
  },
  viewText: {
    fontSize: sp(14),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
  },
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
