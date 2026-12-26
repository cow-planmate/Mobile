import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { FIXED_SLOT_TEXT_SCALE } from '../../../../utils/textScale';
import { styles } from '../../screens/ItineraryEditorScreen.styles';

/** 도구줄의 아이콘 버튼. 테두리와 바탕 없이 아이콘과 이름만 보인다. */
const ToolbarIconButton = ({
  label,
  caption,
  children,
  onPress,
  disabled = false,
  badgeCount,
  targetRef,
}: {
  children: React.ReactNode;
  label: string;
  /** 그림 아래 적는 짧은 이름. 도구 줄에서만 쓴다. */
  caption?: string;
  onPress: () => void;
  disabled?: boolean;
  badgeCount?: number;
  /** 첫 진입 안내가 이 버튼을 짚을 수 있게 다는 ref. */
  targetRef?: (node: unknown) => void;
}) => (
  <TouchableOpacity
    ref={targetRef}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.6}
    hitSlop={4}
    style={[
      styles.toolbarIconButton,
      !!caption && styles.toolbarToolButton,
      disabled && styles.toolbarIconButtonDisabled,
    ]}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
  >
    {children}
    {!!caption && (
      <Text
        style={styles.toolbarToolCaption}
        maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        numberOfLines={1}
      >
        {caption}
      </Text>
    )}
    {typeof badgeCount === 'number' && badgeCount > 0 && (
      <View style={[styles.toolbarBadge, !!caption && styles.toolbarToolBadge]}>
        <Text
          style={styles.toolbarBadgeText}
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          {badgeCount > 9 ? '9+' : badgeCount}
        </Text>
      </View>
    )}
  </TouchableOpacity>
);

export default ToolbarIconButton;
