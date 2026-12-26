import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { normalize } from '../../utils/normalize';
import CountBadge from './CountBadge';

export interface UnderlineTabItem {
  key: string;
  label: string;
  count?: number;
  /** 안 읽은 수. 0보다 크면 이름 옆에 빨간 표시로 붙는다. */
  badge?: number;
  /** 화면 읽기 프로그램이 읽을 이름. 숫자의 뜻을 풀어 줄 때 쓴다. */
  accessibilityLabel?: string;
  icon?: React.ReactNode;
}

export interface UnderlineTabsProps {
  items: UnderlineTabItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
  scrollable?: boolean;
  /**
   * 고정 탭의 가로 배치.
   *
   * 'fill'은 폭을 똑같이 나눠 가진다(기본). 'start'는 글자 폭만 차지하고 왼쪽에
   * 붙는다 — 탭 이름의 길이 차이가 그대로 보여야 할 때 쓴다.
   */
  align?: 'fill' | 'start';
  /**
   * 이름이 긴 탭을 균등하게 나눌 때 쓴다. 글자를 14에서 13.5로 줄이고 좌우
   * 여백을 12에서 4로 좁혀, 세 칸으로 나눠도 이름이 한 줄에 들어가게 한다.
   */
  compact?: boolean;
  /**
   * 'plain'은 일정 편집 화면의 일차 탭과 같은 표현이다. 고른 탭은 검정 굵은
   * 글자에 파란 밑줄만 긋고, 탭 줄 아래 선은 그리지 않는다. 기본값은 지금처럼
   * 글자와 밑줄을 함께 파랗게 칠한다. 'mono'는 고른 탭의 글자와 밑줄을 모두
   * 검정으로 하고 개수도 이름과 같은 글자로 쓴다.
   */
  variant?: 'default' | 'plain' | 'mono';
  style?: StyleProp<ViewStyle>;
}

export default function UnderlineTabs({
  items,
  selectedKey,
  onSelect,
  scrollable = true,
  align = 'fill',
  compact = false,
  variant = 'default',
  style,
}: UnderlineTabsProps) {
  const plain = variant === 'plain';
  const mono = variant === 'mono';
  const tabs = items.map(item => {
    const isActive = item.key === selectedKey;
    const activeLabel =
      plain || mono ? styles.labelActivePlain : styles.labelActive;
    return (
      <TouchableOpacity
        key={item.key}
        style={[
          styles.tab,
          compact && styles.tabCompact,
          mono && styles.tabMono,
          !scrollable && align === 'fill' && styles.tabFlexible,
          isActive && styles.tabActive,
          isActive && mono && styles.tabActiveMono,
        ]}
        onPress={() => onSelect(item.key)}
        activeOpacity={0.7}
        accessibilityRole="tab"
        accessibilityLabel={item.accessibilityLabel}
        accessibilityState={{ selected: isActive }}
      >
        {item.icon ? <View style={styles.icon}>{item.icon}</View> : null}
        <Text
          style={[
            styles.label,
            compact && styles.labelCompact,
            plain && styles.labelPlain,
            mono && styles.labelMono,
            isActive && activeLabel,
          ]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
        {item.count !== undefined ? (
          <Text
            style={[
              styles.count,
              mono && styles.labelMono,
              isActive && activeLabel,
            ]}
          >
            {item.count}
          </Text>
        ) : null}
        {item.badge ? <CountBadge count={item.badge} /> : null}
      </TouchableOpacity>
    );
  });

  const containerStyle = [
    styles.container,
    plain && styles.containerPlain,
    style,
  ];

  if (!scrollable) {
    return (
      <View style={containerStyle} accessibilityRole="tablist">
        {tabs}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={containerStyle}
      contentContainerStyle={styles.scrollContent}
      accessibilityRole="tablist"
    >
      {tabs}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: normalize(8),
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(11),
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabCompact: {
    paddingHorizontal: normalize(4),
  },
  tabFlexible: {
    flex: 1,
    justifyContent: 'center',
  },
  tabActive: {
    borderBottomColor: '#1344FF',
  },
  tabMono: {
    height: normalize(48),
    paddingVertical: 0,
  },
  tabActiveMono: {
    borderBottomColor: '#1A1A1A',
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
  },
  labelCompact: {
    fontSize: normalize(13.5),
  },
  labelActive: {
    color: '#1344FF',
  },
  containerPlain: {
    borderBottomWidth: 0,
  },
  // 고르지 않은 탭은 흰 바탕 위라 textMuted로도 대비(4.8:1)가 된다.
  labelPlain: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  labelMono: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  labelActivePlain: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  count: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#6B7280',
  },
});
