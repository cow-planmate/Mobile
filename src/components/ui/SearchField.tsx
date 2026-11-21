import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Search from 'lucide-react-native/dist/esm/icons/search';
import { tokens } from '../../theme/tokens';
import { normalize } from '../../utils/normalize';

export interface SearchFieldProps
  extends Pick<
    TextInputProps,
    'value' | 'onChangeText' | 'placeholder' | 'returnKeyType' | 'onSubmitEditing'
  > {
  /** 화면 낭독기가 읽을 칸 이름. 안내 문구는 입력하면 사라지므로 따로 둔다. */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * 목록 위 검색칸.
 *
 * 테두리 없이 회색 면으로 칸을 드러내고, 입력 중일 때만 파란 테두리를 두른다.
 * 회색 면 위 글자라 안내 문구와 돋보기는 textMuted 대신 textLabel을 쓴다 —
 * textMuted는 pageGround 위에서 대비가 4.35:1로 기준에 못 미친다.
 */
export default function SearchField({
  accessibilityLabel,
  style,
  ...inputProps
}: SearchFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.field, focused && styles.fieldFocused, style]}>
      <Search
        size={normalize(20)}
        color={tokens.colors.textLabel}
        strokeWidth={2}
      />
      <TextInput
        {...inputProps}
        style={styles.input}
        placeholderTextColor={tokens.colors.textLabel}
        accessibilityLabel={accessibilityLabel}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        clearButtonMode="while-editing"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.s),
    height: normalize(48),
    paddingHorizontal: normalize(14),
    borderRadius: tokens.radius.l,
    borderWidth: 1.5,
    borderColor: tokens.colors.pageGround,
    backgroundColor: tokens.colors.pageGround,
  },
  fieldFocused: {
    borderColor: tokens.colors.primary,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
  },
});
