import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { normalize } from '../../utils/normalize';

type ToneName =
  | 'neutral'
  | 'primary'
  | 'hot'
  | 'success'
  | 'warning'
  | 'danger'
  | 'place'
  | 'rating'
  | 'custom';

export interface BadgeProps {
  label: string;
  tone?: ToneName;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function Badge({
  label,
  tone = 'neutral',
  icon,
  style,
}: BadgeProps) {
  const palette = {
    neutral: {
      bg: '#F3F4F6',
      fg: '#6B7280',
    },
    primary: {
      bg: '#EFF6FF',
      fg: '#1344FF',
    },
    hot: {
      bg: '#FEF2F2',
      fg: '#DC2626',
    },
    success: {
      bg: '#F0FDF4',
      fg: '#15803D',
    },
    warning: {
      bg: '#FFFBEB',
      fg: '#B45309',
    },
    danger: {
      bg: '#FEF2F2',
      fg: '#DC2626',
    },
    place: {
      bg: '#ECFDF5',
      fg: '#047857',
    },
    rating: {
      bg: '#FEFCE8',
      fg: '#A16207',
    },
    custom: {
      bg: '#F5F3FF',
      fg: '#6D28D9',
    },
  }[tone];

  return (
    <View style={[styles.base, { backgroundColor: palette.bg }, style]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text style={[styles.label, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: normalize(6),
    paddingVertical: normalize(3),
    borderRadius: 6,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flexShrink: 1,
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Bold',
  },
});
