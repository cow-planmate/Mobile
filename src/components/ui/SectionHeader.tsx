import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { tokens } from '../../theme/tokens';
import { normalize } from '../../utils/normalize';

export interface SectionHeaderProps {
  title: string;
  icon?: React.ReactNode;
  count?: number | string;
  description?: string;
  right?: React.ReactNode;
  /** 'compact'는 창 안 섹션용으로 제목 14·설명 12다. */
  size?: 'default' | 'compact';
  /** 위에 선을 그어 앞 섹션과 가른다. */
  divider?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export default function SectionHeader({
  title,
  icon,
  count,
  description,
  right,
  size = 'default',
  divider = false,
  testID = 'section-header',
  style,
}: SectionHeaderProps) {
  const compact = size === 'compact';
  return (
    <View
      testID={testID}
      style={[styles.container, divider && styles.divider, style]}
    >
      <View style={styles.left}>
        <View style={styles.titleRow}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text
            style={[styles.title, compact && styles.titleCompact]}
            numberOfLines={1}
            accessibilityRole="header"
          >
            {title}
          </Text>
          {count !== undefined ? (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{count}</Text>
            </View>
          ) : null}
        </View>
        {description ? (
          <Text
            style={[styles.description, compact && styles.descriptionCompact]}
            numberOfLines={2}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(8),
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flexShrink: 1,
    fontSize: normalize(tokens.fontSize.ml),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  divider: {
    marginTop: normalize(14),
    paddingTop: normalize(14),
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  titleCompact: {
    fontSize: normalize(tokens.fontSize.s),
  },
  descriptionCompact: {
    fontSize: normalize(tokens.fontSize.xs),
  },
  countBadge: {
    paddingHorizontal: normalize(7),
    paddingVertical: normalize(2),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.primaryTint,
  },
  countText: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
  description: {
    marginTop: normalize(4),
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
  },
  right: {
    flexShrink: 0,
  },
});
