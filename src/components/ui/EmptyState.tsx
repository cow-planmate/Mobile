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
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
  title,
  description,
  icon,
  loading = false,
  actionLabel,
  onAction,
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
          style={styles.action}
          onPress={onAction}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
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
  actionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
