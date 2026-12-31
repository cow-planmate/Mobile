import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { normalize } from '../../../utils/normalize';
import { AUTH_A, FONTS } from '../authTokens';

type Props = TextInputProps & {
  label: string;
  /** 창 제목이 이름표를 대신할 때 글자를 숨긴다. 스크린 리더는 그대로 읽는다. */
  hideLabel?: boolean;
  invalid?: boolean;
  /** 입력칸 오른쪽 안에 놓는 단추. */
  action?: React.ReactNode;
  /** 다른 칸에서 이 칸으로 커서를 옮길 때 쓴다. */
  fieldRef?: React.RefObject<TextInput | null>;
};

/** 창 안의 입력칸. 이름표는 칸 위에 두고, 쓰는 칸은 파란 테두리, 틀린 칸은 빨간 테두리로 알린다. */
export default function SheetField({
  label,
  hideLabel = false,
  invalid = false,
  action,
  autoFocus = false,
  fieldRef,
  onFocus,
  onBlur,
  ...inputProps
}: Props) {
  const [focused, setFocused] = useState(false);
  const ownRef = useRef<TextInput>(null);
  const inputRef = fieldRef ?? ownRef;

  useDialogFocus(inputRef, autoFocus);

  return (
    <View>
      {!hideLabel && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          invalid && styles.boxInvalid,
        ]}
      >
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholderTextColor={AUTH_A.textMuted}
          accessibilityLabel={label}
          {...inputProps}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: normalize(10),
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
  },
  // 테두리는 늘 두고 색만 바꿔, 누를 때 글자가 밀리지 않게 한다.
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(52),
    paddingRight: normalize(2.5),
    borderRadius: normalize(12),
    borderWidth: 1.5,
    borderColor: AUTH_A.fill,
    backgroundColor: AUTH_A.fill,
  },
  boxFocused: { borderColor: AUTH_A.primary },
  boxInvalid: { borderColor: AUTH_A.error },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    paddingLeft: normalize(14.5),
    paddingRight: normalize(8),
    paddingVertical: 0,
    fontSize: normalize(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.text,
  },
});
