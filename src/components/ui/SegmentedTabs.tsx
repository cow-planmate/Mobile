import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { normalize } from '../../utils/normalize';

export interface SegmentedTabItem {
  key: string;
  label: string;
  /** 라벨 옆에 작게 붙는 보조 숫자. 예: 완료/전체 `2/5` */
  meta?: string;
}

export interface SegmentedTabsProps {
  items: SegmentedTabItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** 'large'는 칸 자체를 44로 키우고 보조 숫자를 라벨과 같은 크기로 둔다. */
  size?: 'default' | 'large';
  style?: StyleProp<ViewStyle>;
}

/**
 * 선택지 2~4개를 한 줄로 고르는 작은 분리형 탭.
 *
 * 회색 줄 안에서 고른 칸만 흰 면으로 올라온다. 칸 높이를 32로 낮춰, 목록이
 * 주인공인 창에서 탭이 자리를 많이 차지하지 않게 한다.
 */
export default function SegmentedTabs({
  items,
  selectedKey,
  onSelect,
  size = 'default',
  style,
}: SegmentedTabsProps) {
  const isLarge = size === 'large';
  return (
    <View
      style={[styles.track, isLarge && styles.trackLarge, style]}
      accessibilityRole="tablist"
    >
      {items.map(item => {
        const isActive = item.key === selectedKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.tab,
              isLarge && styles.tabLarge,
              isActive && styles.tabActive,
            ]}
            onPress={() => onSelect(item.key)}
            // 보이는 높이는 32이지만 누르는 영역은 위아래 6씩 넓혀 44로 맞춘다.
            hitSlop={isLarge ? undefined : { top: 6, bottom: 6 }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[
                styles.label,
                isLarge && styles.labelLarge,
                isActive && styles.labelActive,
                isLarge && isActive && styles.labelLargeActive,
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.meta !== undefined ? (
              <Text
                style={[styles.meta, isLarge && styles.metaLarge]}
                numberOfLines={1}
              >
                {item.meta}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: normalize(3),
    gap: normalize(2),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  trackLarge: { gap: 0, borderRadius: normalize(13) },
  tab: {
    flex: 1,
    height: normalize(32),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(5),
    borderRadius: normalize(8),
  },
  tabLarge: { height: normalize(44), borderRadius: normalize(10) },
  tabActive: {
    backgroundColor: '#FFFFFF',
  },
  label: {
    flexShrink: 1,
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  labelActive: {
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  labelLarge: { color: '#4B5563' },
  labelLargeActive: { fontFamily: 'Pretendard-Bold' },
  meta: {
    flexShrink: 0,
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  metaLarge: { fontSize: normalize(14), fontFamily: 'Pretendard-Medium' },
});
