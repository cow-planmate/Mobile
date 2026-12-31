import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import SheetField from './SheetField';

type UpdateValueModalProps = {
  visible: boolean;
  title: string;
  label: string;
  initialValue: string;
  keyboardType?: 'default' | 'number-pad' | 'email-address';

  maxLength?: number;
  /** 동작을 말하는 문구. "제목 저장"처럼 쓴다. */
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
};

export default function UpdateValueModal({
  visible,
  title,
  label,
  initialValue,
  keyboardType = 'default',
  maxLength,
  confirmLabel = '저장',
  onClose,
  onConfirm,
}: UpdateValueModalProps) {
  const [value, setValue] = useState(initialValue);
  const isEmpty = !value.trim();

  useEffect(() => {
    if (visible) {
      setValue(initialValue);
    }
  }, [visible, initialValue]);

  const handleConfirm = () => {
    if (isEmpty) return;
    onConfirm(value);
    onClose();
  };

  return (
    <PopupModal
      visible={visible}
      title={title}
      titleSize="small"
      compactHeader
      avoidKeyboard
      footerDivider
      onClose={onClose}
      footer={
        <Touch
          big
          style={[styles.button, isEmpty && styles.buttonOff]}
          onPress={handleConfirm}
          disabled={isEmpty}
          accessibilityRole="button"
          accessibilityLabel={confirmLabel}
          accessibilityState={{ disabled: isEmpty }}
        >
          <Text style={[styles.buttonText, isEmpty && styles.buttonTextOff]}>
            {confirmLabel}
          </Text>
        </Touch>
      }
    >
      <View style={styles.group}>
        <SheetField
          label={label}
          hideLabel
          value={value}
          onChangeText={setValue}
          placeholder={label}
          keyboardType={keyboardType}
          maxLength={maxLength}
          returnKeyType="done"
          onSubmitEditing={handleConfirm}
          autoFocus
        />
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  group: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  button: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOff: { backgroundColor: '#E5E7EB' },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  buttonTextOff: { color: '#4B5563' },
});
