import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Touch from '../../../components/ui/Touch';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

interface AuthPrimaryButtonProps {
  label: string;
  onPress: () => void;
  /** 입력이 덜 찼을 때 회색으로 보인다. 눌러서 안내를 받을 수 있게 누르는 건 막지 않는다. */
  muted?: boolean;
  loading?: boolean;
  /** 처리 중에 버튼에 적는 말. */
  loadingLabel?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** 큰 버튼: 홈의 '나만의 일정 만들기'와 같은 높이 56·모서리 16. 덜 찼을 땐 회색 면. */
export default function AuthPrimaryButton({
  label,
  onPress,
  muted = false,
  loading = false,
  loadingLabel = '확인 중…',
  disabled = false,
  accessibilityLabel,
}: AuthPrimaryButtonProps) {
  const isGray = muted || loading;
  const labelColor = loading
    ? AUTH_A.textStrong
    : muted
    ? AUTH_A.textMuted
    : AUTH_A.white;
  return (
    <Touch
      big={!isGray}
      style={[styles.button, { backgroundColor: isGray ? AUTH_A.line : AUTH_A.primary }]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy: loading }}
    >
      {loading && (
        <Spinner color={AUTH_A.textStrong} trackColor={AUTH_A.underline} />
      )}
      <Text style={[styles.label, { color: labelColor }]}>
        {loading ? loadingLabel : label}
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: sf(56),
    borderRadius: sf(16),
    flexDirection: 'row',
    gap: sf(8),
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  label: {
    fontSize: sp(17),
    fontFamily: FONTS.bold,
    letterSpacing: -0.3,
  },
});
