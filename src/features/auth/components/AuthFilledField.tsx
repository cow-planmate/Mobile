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

/** 시안 입력칸: 이름표는 칸 안 맨 위(작게), 그 아래에 입력, 칸은 회색 면. 오류·완료는 1.5 두께 테두리로 알린다. */
export default function AuthFilledField({
  label,
  state = 'default',
  style,
  children,
}: AuthFilledFieldProps) {
  const [focused, setFocused] = useState(false);

  // 칸 안의 입력에 초점이 가면 파란 테두리로 지금 쓰는 칸을 알린다.
  const items = React.Children.toArray(children).map(child => {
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
  // 눈 모양·인증번호 요청 같은 단추는 이름표 줄 밖 오른쪽에 둔다. 단추가 커도 칸 높이가 늘지 않는다.
  const isAction = (child: React.ReactNode) =>
    React.isValidElement(child) &&
    (child.props as any).accessibilityRole === 'button';
  const fieldItems = items.filter(child => !isAction(child));
  const actionItems = items.filter(isAction);
  const ring = state === 'default' && focused ? AUTH_A.primary : RING[state];

  return (
    <View style={style}>
      <View style={[styles.box, { borderColor: ring }]}>
        <View style={styles.main}>
          <Text style={styles.label}>{label}</Text>
          <View style={styles.row}>{fieldItems}</View>
        </View>
        {actionItems.length > 0 && (
          <View style={styles.actions}>{actionItems}</View>
        )}
      </View>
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
  box: {
    minHeight: sf(64),
    borderRadius: sf(16),
    borderWidth: 1.5,
    backgroundColor: AUTH_A.fill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: sf(6),
    paddingLeft: sf(16) - 1.5,
    paddingRight: sf(6) - 1.5,
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: sp(12),
    fontFamily: FONTS.medium,
    color: AUTH_A.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
  },
});
