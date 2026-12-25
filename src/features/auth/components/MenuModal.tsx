import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { styles } from './MenuModal.styles';

export type MenuIcon = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

export type MenuOption = {
  label: string;
  action: string;
  isDestructive?: boolean;
  icon: MenuIcon;
};

type MenuModalProps = {
  visible: boolean;
  /** 메뉴의 대상 이름. 없으면 accessibilityLabel로 창 이름을 알린다. */
  title?: string;
  accessibilityLabel?: string;
  /** 주면 가운데 대신 화면 아래에서 이만큼 띄워 놓는다. */
  bottomGap?: number;
  options: MenuOption[];
  onClose: () => void;
  onSelect: (action: string) => void;
};

export default function MenuModal({
  visible,
  title,
  accessibilityLabel,
  bottomGap,
  options,
  onClose,
  onSelect,
}: MenuModalProps) {
  return (
    <PopupModal
      visible={visible}
      title={title}
      titleSize="small"
      accessibilityLabel={accessibilityLabel}
      bottomGap={bottomGap}
      compactHeader
      footer={null}
      onClose={onClose}
    >
      <View style={styles.list}>
        {options.map(option => (
          <TouchableOpacity
            key={option.label}
            style={styles.row}
            onPress={() => onSelect(option.action)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={option.label}
          >
            <option.icon
              size={normalize(20)}
              color={option.isDestructive ? '#DC2626' : '#4B5563'}
              strokeWidth={1.8}
            />
            <Text
              style={[styles.text, option.isDestructive && styles.textDanger]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </PopupModal>
  );
}
