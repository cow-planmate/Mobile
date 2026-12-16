import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import PressableScale from './PressableScale';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

interface AuthPrimaryButtonProps {
  label: string;
  onPress: () => void;
  /** 입력이 덜 찼을 때 회색으로 보인다. 눌러서 안내를 받을 수 있게 누르는 건 막지 않는다. */
  muted?: boolean;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** 큰 버튼: 홈의 '나만의 일정 만들기'와 같은 높이 56·모서리 16. 덜 찼을 땐 회색 면. */
export default function AuthPrimaryButton({
  label,
  onPress,
  muted = false,
  loading = false,
  disabled = false,
  accessibilityLabel,
}: AuthPrimaryButtonProps) {
  const background = muted ? AUTH_A.line : AUTH_A.primary;
  return (
    <PressableScale
      style={[styles.button, { backgroundColor: background }]}
      baseColor={background}
      pressedColor={background}
      scaleTo={0.985}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy: loading }}
    >
      {loading ? (
        <Spinner
          color={muted ? AUTH_A.textMuted : AUTH_A.white}
          trackColor="transparent"
        />
      ) : (
        <Text
          style={[
            styles.label,
            { color: muted ? AUTH_A.textMuted : AUTH_A.white },
          ]}
        >
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: sf(56),
    borderRadius: sf(16),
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
