import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Touch from './Touch';
import { normalize } from '../../utils/normalize';

export type CardVariant = 'elevated' | 'outlined' | 'flat';
export type CardPadding = 'none' | 's' | 'm' | 'l';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
}

const PADDINGS: Record<CardPadding, number> = {
  none: 0,
  s: normalize(12),
  m: normalize(16),
  l: normalize(20),
};

export default function Card({
  children,
  variant = 'elevated',
  padding = 'm',
  style,
  onPress,
  onLongPress,
  accessibilityLabel,
}: CardProps) {
  const composed = [
    styles.base,
    styles[variant],
    { padding: PADDINGS[padding] },
    style,
  ];

  if (!onPress && !onLongPress) {
    return <View style={composed}>{children}</View>;
  }

  return (
    <Touch
      style={composed}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </Touch>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  elevated: {
    shadowColor: '#1A1A1A',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  outlined: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  flat: {
    shadowColor: 'transparent',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
});
