import React from 'react';
import { Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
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
          <Touch
            key={option.label}
            style={styles.row}
            onPress={() => onSelect(option.action)}
            accessibilityRole="button"
            accessibilityLabel={option.label}
          >
            <option.icon
              size={normalize(20)}
              color={option.isDestructive ? '#CF2020' : '#4B5563'}
              strokeWidth={1.8}
            />
            <Text
              style={[styles.text, option.isDestructive && styles.textDanger]}
            >
              {option.label}
            </Text>
          </Touch>
        ))}
      </View>
    </PopupModal>
  );
}
