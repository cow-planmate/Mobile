import React from 'react';
import { StyleSheet } from 'react-native';
import Minus from 'lucide-react-native/dist/esm/icons/minus';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import Touch from './Touch';
import { normalize } from '../../utils/normalize';

interface StepButtonProps {
  kind: 'minus' | 'plus';
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

/** 수를 하나씩 바꾸는 회색 동그라미. 못 누를 때는 흐리게만 해 자리를 남긴다. */
export default function StepButton({
  kind,
  onPress,
  disabled = false,
  accessibilityLabel,
}: StepButtonProps) {
  const Icon = kind === 'minus' ? Minus : Plus;
  return (
    <Touch
      style={[styles.button, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
    >
      <Icon size={normalize(16)} color={'#1A1A1A'} strokeWidth={2.2} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(22),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  disabled: { opacity: 0.4 },
});
