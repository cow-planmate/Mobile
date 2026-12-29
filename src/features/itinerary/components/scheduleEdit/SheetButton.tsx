import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Touch from '../../../../components/ui/Touch';
import { normalize } from '../../../../utils/normalize';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  /** 두 버튼을 나란히 둘 때 켠다. */
  fill?: boolean;
};

/** 여행 기간 변경 시트들이 함께 쓰는 아래쪽 버튼. */
export default function SheetButton({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  fill = false,
}: Props) {
  const secondary = variant === 'secondary';
  return (
    <Touch
      big={!secondary}
      style={[
        styles.button,
        secondary && styles.secondary,
        disabled && styles.disabled,
        fill && styles.fill,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Text
        style={[
          styles.text,
          secondary && styles.textSecondary,
          disabled && styles.textDisabled,
        ]}
      >
        {label}
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: '#F1F3F5' },
  disabled: { backgroundColor: '#E5E7EB' },
  fill: { flex: 1 },
  text: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  textSecondary: { color: '#1A1A1A' },
  textDisabled: { color: '#4B5563' },
});
