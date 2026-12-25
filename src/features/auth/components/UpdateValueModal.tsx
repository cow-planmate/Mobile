import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { AUTH_A } from '../authTokens';
import AuthFilledField, { filledInputStyle } from './AuthFilledField';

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

  useEffect(() => {
    if (visible) {
      setValue(initialValue);
    }
  }, [visible, initialValue]);

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel={title}
      compactHeader
      avoidKeyboard
      footerDivider
      onClose={onClose}
      footer={
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            onConfirm(value);
            onClose();
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={confirmLabel}
        >
          <Text style={styles.buttonText}>{confirmLabel}</Text>
        </TouchableOpacity>
      }
    >
      <View style={styles.group}>
        <AuthFilledField label={label}>
          <TextInput
            style={filledInputStyle}
            value={value}
            onChangeText={setValue}
            keyboardType={keyboardType}
            maxLength={maxLength}
            autoFocus
            placeholderTextColor={AUTH_A.textMuted}
            accessibilityLabel={label}
          />
        </AuthFilledField>
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  group: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(18),
  },
  button: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
