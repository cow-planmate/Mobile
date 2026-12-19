import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Spinner } from '../common/LoadingSpinner';
import { normalize } from '../../utils/normalize';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  /** 'neutral'은 회색 면 단추. 같은 화면에 강조 단추가 따로 있을 때 쓴다. */
  actionTone?: 'primary' | 'neutral';
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
  title,
  description,
  icon,
  loading = false,
  actionLabel,
  onAction,
  actionTone = 'primary',
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      {loading ? <Spinner color={'#1344FF'} /> : icon}
      <Text style={styles.title}>{title}</Text>
      {description ? (
        <Text style={styles.description}>{description}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={[
            styles.action,
            actionTone === 'neutral' && styles.actionNeutral,
          ]}
          onPress={onAction}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.actionText,
              actionTone === 'neutral' && styles.actionTextNeutral,
            ]}
          >
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    paddingVertical: normalize(40),
    paddingHorizontal: normalize(24),
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  title: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
    textAlign: 'center',
  },
  description: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    textAlign: 'center',
  },
  action: {
    marginTop: normalize(8),
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(10),
    borderRadius: 12,
    backgroundColor: '#1344FF',
  },
  actionNeutral: {
    backgroundColor: '#F1F3F5',
  },
  actionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  actionTextNeutral: {
    color: '#1A1A1A',
  },
});
