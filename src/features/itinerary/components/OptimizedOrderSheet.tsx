import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EdgeScrollView } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';
import { formatMinutes } from '../utils/formatDuration';
import { NumberBadge, ROUTE_TOP_BAR_BOTTOM } from './RouteSegmentSheet';

interface OptimizedOrderSheetProps {
  /** 새 순서대로 늘어놓은 장소와 원래 몇 번째였는지 */
  items: { id: string; name: string; originalNumber: number }[];
  /** 자동차로 갈 때 걸리는 시간(분). 모르면 null. */
  beforeMinutes: number | null;
  afterMinutes: number | null;
  onCancel: () => void;
  onApply: () => void;
  onLayoutHeight?: (height: number) => void;
}

/** 순서를 바꾸기 전에 새 순서와 줄어드는 시간을 보여 주고 확인받는 시트 */
export default function OptimizedOrderSheet({
  items,
  beforeMinutes,
  afterMinutes,
  onCancel,
  onApply,
  onLayoutHeight,
}: OptimizedOrderSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();

  return (
    <View
      style={[
        styles.panel,
        {
          maxHeight:
            winHeight - insets.top - ROUTE_TOP_BAR_BOTTOM - normalize(12),
          paddingBottom: insets.bottom + normalize(18),
        },
      ]}
      onLayout={event => onLayoutHeight?.(event.nativeEvent.layout.height)}
      accessibilityViewIsModal
    >
      <Text style={styles.title} accessibilityRole="header">
        이 순서로 바꿀까요?
      </Text>
      {beforeMinutes != null && afterMinutes != null && (
        <Text style={styles.saving}>
          <Text style={styles.savingStrong}>
            자동차로 {formatMinutes(beforeMinutes - afterMinutes)} 줄어요
          </Text>{' '}
          ({formatMinutes(beforeMinutes)} → {formatMinutes(afterMinutes)})
        </Text>
      )}
      <EdgeScrollView
        frameStyle={styles.listFrame}
        contentContainerStyle={styles.list}
      >
        {items.map((item, index) => (
          <View key={item.id} style={styles.row}>
            <NumberBadge number={index + 1} />
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.originalNumber !== index + 1 && (
              <Text style={styles.original}>
                원래 {item.originalNumber}번째
              </Text>
            )}
          </View>
        ))}
      </EdgeScrollView>
      <Text style={styles.note}>함께 짜는 멤버에게도 바뀐 순서로 보여요.</Text>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.cancel]}
          onPress={onCancel}
          activeOpacity={0.8}
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>취소</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.apply]}
          onPress={onApply}
          activeOpacity={0.8}
          accessibilityRole="button"
        >
          <Text style={styles.applyText}>이 순서로 바꾸기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: normalize(20),
    borderTopLeftRadius: normalize(20),
    borderTopRightRadius: normalize(20),
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  title: {
    paddingHorizontal: normalize(16),
    fontSize: normalize(18),
    lineHeight: normalize(26),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  saving: {
    marginTop: normalize(2),
    paddingHorizontal: normalize(16),
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    fontVariant: ['tabular-nums'],
  },
  savingStrong: { fontFamily: 'Pretendard-Bold', color: '#1344FF' },
  listFrame: { marginTop: normalize(8) },
  list: { paddingHorizontal: normalize(16) },
  row: {
    height: normalize(44),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  name: {
    flex: 1,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  original: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  note: {
    marginTop: normalize(4),
    paddingHorizontal: normalize(16),
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  actions: {
    flexDirection: 'row',
    gap: normalize(8),
    paddingTop: normalize(12),
    paddingHorizontal: normalize(16),
  },
  button: {
    height: normalize(56),
    borderRadius: normalize(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { flex: 1, backgroundColor: '#F1F3F5' },
  apply: { flex: 2, backgroundColor: '#1344FF' },
  cancelText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  applyText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
