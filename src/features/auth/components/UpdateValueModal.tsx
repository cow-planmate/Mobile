import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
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
      title={title}
      onClose={onClose}
      onDone={() => onConfirm(value)}
      doneLabel="확인"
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
    paddingBottom: normalize(4),
  },
});
