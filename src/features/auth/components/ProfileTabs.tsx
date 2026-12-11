import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';

export interface ProfileTabItem {
  key: string;
  label: string;
  /** 라벨 옆에 붙는 개수. 예: 예정된 일정 2 */
  count?: number;
}

interface ProfileTabsProps {
  items: ProfileTabItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * 카드 안에서 고르는 칸 탭. 개수를 라벨 옆에 붙일 수 있다.
 *
 * 공용 SegmentedTabs는 칸 높이가 32라 시안(35)과 달라 따로 둔다.
 */
export function ProfileSegmentTabs({
  items,
  selectedKey,
  onSelect,
  style,
}: ProfileTabsProps) {
  return (
    <View style={[styles.segTrack, style]} accessibilityRole="tablist">
      {items.map(item => {
        const isActive = item.key === selectedKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.segTab, isActive && styles.segTabActive]}
            onPress={() => onSelect(item.key)}
            // 보이는 높이는 35이지만 누르는 영역은 위아래 5씩 넓혀 45로 맞춘다.
            hitSlop={{ top: 5, bottom: 5 }}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[styles.segLabel, isActive && styles.segLabelActive]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.count !== undefined ? (
              <Text
                style={[styles.segCount, isActive && styles.segCountActive]}
              >
                {item.count}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/**
 * 회색 바탕 위에서 고르는 밑줄 탭. 고른 탭은 검정 굵은 글자에 검정 밑줄이고 개수는 파랑이다.
 *
 * 마이페이지 시안 B의 일정 구분 모양이다. 공용 UnderlineTabs는 파랑 밑줄이라 쓰지 않는다.
 */
export function ProfileLineTabs({
  items,
  selectedKey,
  onSelect,
  style,
}: ProfileTabsProps) {
  return (
    <View style={[styles.lineTrack, style]} accessibilityRole="tablist">
      {items.map(item => {
        const isActive = item.key === selectedKey;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.lineTab, isActive && styles.lineTabActive]}
            onPress={() => onSelect(item.key)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[styles.lineLabel, isActive && styles.lineLabelActive]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.count !== undefined ? (
              <Text
                style={[styles.lineCount, isActive && styles.lineCountActive]}
              >
                {item.count}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segTrack: {
    flexDirection: 'row',
    padding: normalize(3),
    gap: normalize(2),
    borderRadius: normalize(13),
    backgroundColor: tokens.colors.pageGround,
  },
  segTab: {
    flex: 1,
    minWidth: 0,
    height: normalize(35),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    borderRadius: normalize(9),
  },
  segTabActive: {
    backgroundColor: tokens.colors.white,
  },
  segLabel: {
    flexShrink: 1,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
  },
  segLabelActive: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  segCount: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  segCountActive: {
    color: tokens.colors.primary,
  },

  lineTrack: {
    flexDirection: 'row',
    paddingHorizontal: normalize(4),
  },
  lineTab: {
    height: normalize(44),
    marginRight: normalize(14),
    paddingHorizontal: normalize(4),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  lineTabActive: {
    borderBottomColor: tokens.colors.text,
  },
  lineLabel: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
  },
  lineLabelActive: {
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  lineCount: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  lineCountActive: {
    color: tokens.colors.primary,
  },
});
