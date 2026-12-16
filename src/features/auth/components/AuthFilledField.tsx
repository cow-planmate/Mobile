import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

export type FilledFieldState = 'default' | 'error' | 'ok';

interface AuthFilledFieldProps {
  label: string;
  state?: FilledFieldState;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const RING: Record<FilledFieldState, string> = {
  default: 'transparent',
  error: AUTH_A.error,
  ok: AUTH_A.primary,
};

/** 시안 A안 입력칸: 이름표는 칸 위, 칸은 회색 면. 오류·완료는 1.5 두께 테두리로만 알린다. */
export default function AuthFilledField({
  label,
  state = 'default',
  style,
  children,
}: AuthFilledFieldProps) {
  const [focused, setFocused] = useState(false);

  // 칸 안의 입력에 초점이 가면 파란 테두리로 지금 쓰는 칸을 알린다.
  const content = React.Children.map(children, child => {
    if (React.isValidElement(child) && child.type === TextInput) {
      const props: any = child.props;
      return React.cloneElement(child as React.ReactElement<any>, {
        onFocus: (event: unknown) => {
          setFocused(true);
          props.onFocus?.(event);
        },
        onBlur: (event: unknown) => {
          setFocused(false);
          props.onBlur?.(event);
        },
      });
    }
    return child;
  });
  const ring = state === 'default' && focused ? AUTH_A.primary : RING[state];

  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, { borderColor: ring }]}>{content}</View>
    </View>
  );
}

export const filledInputStyle = {
  flex: 1,
  minWidth: 0,
  padding: 0,
  fontSize: sp(16),
  fontFamily: FONTS.regular,
  color: AUTH_A.text,
  includeFontPadding: false,
  textAlignVertical: 'center',
} as const;

const styles = StyleSheet.create({
  label: {
    marginBottom: sf(8),
    marginLeft: sf(2),
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.textStrong,
    letterSpacing: -0.2,
  },
  box: {
    height: sf(52),
    borderRadius: sf(12),
    borderWidth: 1.5,
    backgroundColor: AUTH_A.fill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
    paddingLeft: sf(16) - 1.5,
    paddingRight: sf(6) - 1.5,
  },
});
