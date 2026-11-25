import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { tokens } from '../../theme/tokens';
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
  style?: StyleProp<ViewStyle>;
}

/**
 * 선택지 2~4개를 한 줄로 고르는 작은 분리형 탭.
 *
 * 회색 줄 안에서 고른 칸만 흰 면으로 올라온다. 칸 높이를 36으로 낮춰, 목록이
 * 주인공인 창에서 탭이 자리를 많이 차지하지 않게 한다.
 */
export default function SegmentedTabs({
  items,
  selectedKey,
  onSelect,
  style,
}: SegmentedTabsProps) {
  return (
    <View style={[styles.track, style]} accessibilityRole="tablist">
      {items.map(item => {
        const isActive = item.key === selectedKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.tab, isActive && styles.tabActive]}
            onPress={() => onSelect(item.key)}
            // 보이는 높이는 36이지만 누르는 영역은 위아래 4씩 넓혀 44로 맞춘다.
            hitSlop={{ top: 4, bottom: 4 }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.meta !== undefined ? (
              <Text style={styles.meta} numberOfLines={1}>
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
    borderRadius: normalize(tokens.radius.l),
    backgroundColor: tokens.colors.pageGround,
  },
  tab: {
    flex: 1,
    height: normalize(36),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(5),
    borderRadius: normalize(tokens.radius.m),
  },
  tabActive: {
    backgroundColor: tokens.colors.white,
  },
  label: {
    flexShrink: 1,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
  },
  labelActive: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  meta: {
    flexShrink: 0,
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
