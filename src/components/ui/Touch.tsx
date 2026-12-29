import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  GestureResponderEvent,
  StyleSheet,
  TouchableOpacity,
  TouchableOpacityProps,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { normalize } from '../../utils/normalize';

const PRESS_MS = 120;
const BIG_SCALE = 0.98;

export type TouchProps = Omit<TouchableOpacityProps, 'activeOpacity'> & {
  /** 화면의 주요 동작을 맡은 큰 버튼. 어두워지면서 살짝 작아진다. */
  big?: boolean;
  ref?: React.Ref<any>;
};

/**
 * 앱에서 누르는 곳이 함께 쓰는 틀. 누르면 0.12초 동안 어두워진다.
 *
 * 어두운 막은 버튼의 모서리를 따라 덮는다. 바탕이 없는 아이콘 버튼은 막만 보여
 * 어디를 눌렀는지 알 수 있다.
 */
export default function Touch({
  big = false,
  style,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...rest
}: TouchProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useRef(new Animated.Value(0)).current;

  const animate = (toValue: number) =>
    Animated.timing(pressed, {
      toValue,
      duration: reduceMotion ? 0 : PRESS_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

  // 누른 채로 잠기면 손을 떼는 신호가 오지 않아 어두운 채로 남는다.
  useEffect(() => {
    if (disabled) pressed.setValue(0);
  }, [disabled, pressed]);

  const flat = StyleSheet.flatten(style) as
    | Record<string, number | undefined>
    | undefined;
  // 바탕도 모서리도 없는 글자·아이콘 버튼은 막이 각지지 않게 둥글린다.
  const radius =
    flat?.borderRadius ?? (flat?.backgroundColor ? undefined : normalize(12));
  const scale = pressed.interpolate({
    inputRange: [0, 1],
    outputRange: [1, BIG_SCALE],
  });

  return (
    <TouchableOpacity
      {...rest}
      disabled={disabled}
      activeOpacity={1}
      style={
        big && !reduceMotion
          ? [
              ...(Array.isArray(style) ? style : [style]),
              { transform: [{ scale: scale as unknown as number }] },
            ]
          : style
      }
      onPressIn={(event: GestureResponderEvent) => {
        animate(1);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        animate(0);
        onPressOut?.(event);
      }}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shade,
          {
            borderRadius: radius,
            borderTopLeftRadius: flat?.borderTopLeftRadius,
            borderTopRightRadius: flat?.borderTopRightRadius,
            borderBottomLeftRadius: flat?.borderBottomLeftRadius,
            borderBottomRightRadius: flat?.borderBottomRightRadius,
            opacity: pressed.interpolate({
              inputRange: [0, 1],
              outputRange: [0, big ? 0.14 : 0.08],
            }),
          },
        ]}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  shade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
});
