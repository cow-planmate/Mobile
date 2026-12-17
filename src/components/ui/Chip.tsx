import React from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { normalize } from '../../utils/normalize';

export type ChipVariant = 'solid' | 'soft';
export type ChipSize = 's' | 'm';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  icon?: React.ReactNode;
  variant?: ChipVariant;
  size?: ChipSize;
  style?: StyleProp<ViewStyle>;
}

export default function Chip({
  label,
  selected = false,
  onPress,
  count,
  icon,
  variant = 'solid',
  size = 'm',
  style,
}: ChipProps) {
  const isSolid = variant === 'solid';
  const selectedTextStyle = isSolid
    ? styles.solidSelectedText
    : styles.softSelectedText;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        size === 's' ? styles.sizeS : styles.sizeM,
        isSolid ? styles.solidIdle : styles.softIdle,
        selected && (isSolid ? styles.solidSelected : styles.softSelected),
        style,
      ]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count === undefined ? label : `${label} ${count}개`}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text
        style={[
          styles.label,
          size === 's' ? styles.labelS : styles.labelM,
          selected && selectedTextStyle,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {count !== undefined ? (
        <Text
          style={[
            styles.count,
            size === 's' ? styles.labelS : styles.labelM,
            selected && selectedTextStyle,
          ]}
        >
          {count}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    borderRadius: 9999,
    borderWidth: 1,
  },
  sizeS: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(5),
  },
  sizeM: {
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(8),
  },
  solidIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
  },
  solidSelected: {
    backgroundColor: '#1344FF',
    borderColor: '#1344FF',
  },
  softIdle: {
    backgroundColor: '#F8F9FA',
    borderColor: 'transparent',
  },
  softSelected: {
    backgroundColor: '#F0F4FF',
    borderColor: '#1344FF',
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
  },
  labelS: {
    fontSize: normalize(12),
  },
  labelM: {
    fontSize: normalize(14),
  },
  count: {
    fontFamily: 'Pretendard-Bold',
    color: '#6B7280',
  },
  solidSelectedText: {
    color: '#FFFFFF',
  },
  softSelectedText: {
    color: '#1344FF',
  },
});
