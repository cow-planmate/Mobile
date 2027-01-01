import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Touch from './Touch';
import { Spinner } from '../common/LoadingSpinner';
import { normalize } from '../../utils/normalize';
import { keepWords } from '../../utils/keepWords';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  /** 'surface'는 흰 버튼. 회색 바탕 위에 바로 놓일 때 쓴다. */
  actionTone?: 'neutral' | 'surface';
  /** 카드 테두리와 바탕 없이 글과 버튼만 둔다. */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
  title,
  description,
  icon,
  loading = false,
  actionLabel,
  onAction,
  actionDisabled = false,
  actionTone = 'neutral',
  plain = false,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, plain && styles.plain, style]}>
      {loading ? <Spinner color={'#1344FF'} /> : icon}
      <Text style={styles.title} accessibilityLabel={title}>
        {keepWords(title)}
      </Text>
      {description ? (
        <Text style={styles.description} accessibilityLabel={description}>
          {keepWords(description)}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Touch
          style={[
            styles.action,
            actionTone === 'surface' && styles.actionSurface,
          ]}
          onPress={onAction}
          disabled={actionDisabled}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          accessibilityState={{ disabled: actionDisabled }}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Touch>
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
  plain: {
    paddingVertical: 0,
    paddingHorizontal: normalize(16),
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  // 글자 폭에 딱 맞추면 화면에 따라 끝 글자가 다음 줄로 밀려서 폭을 다 쓴다.
  title: {
    alignSelf: 'stretch',
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.3,
    color: '#1A1A1A',
    textAlign: 'center',
  },
  description: {
    alignSelf: 'stretch',
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    textAlign: 'center',
  },
  action: {
    marginTop: normalize(8),
    height: normalize(44),
    paddingHorizontal: normalize(18),
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  actionSurface: {
    backgroundColor: '#FFFFFF',
  },
  actionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
});
