import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Check from 'lucide-react-native/dist/esm/icons/check';
import PressableScale from './PressableScale';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

const OPTIONS = [
  { key: 'male', label: '남성' },
  { key: 'female', label: '여성' },
] as const;

type Props = {
  value: string;
  onChange: (value: 'male' | 'female') => void;
  /** 고르지 않고 넘어가려 하면 빨간 테두리로 알린다. */
  invalid?: boolean;
  disabled?: boolean;
};

/** 가입 화면들이 함께 쓰는 성별 고르기. 고른 쪽은 검정 바탕에 흰 체크로 알린다. */
export default function GenderButtons({
  value,
  onChange,
  invalid = false,
  disabled = false,
}: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map(option => {
        const selected = value === option.key;
        const background = selected ? AUTH_A.text : AUTH_A.fill;
        return (
          <PressableScale
            key={option.key}
            style={[
              styles.button,
              invalid && styles.buttonError,
              { backgroundColor: background },
            ]}
            baseColor={background}
            pressedColor={background}
            scaleTo={0.96}
            onPress={() => onChange(option.key)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={option.label}
          >
            {selected && (
              <Check size={sf(14)} color={AUTH_A.white} strokeWidth={3} />
            )}
            <Text style={[styles.text, selected && styles.textSelected]}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: sf(8) },
  button: {
    flex: 1,
    height: sf(52),
    flexDirection: 'row',
    gap: sf(6),
    borderRadius: sf(12),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  buttonError: { borderColor: AUTH_A.error },
  text: {
    fontSize: sp(16),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
  },
  textSelected: { fontFamily: FONTS.bold, color: AUTH_A.white },
});
