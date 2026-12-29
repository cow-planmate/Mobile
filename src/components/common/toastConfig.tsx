import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { ToastConfig } from 'react-native-toast-message';
import Svg, { Circle, Path } from 'react-native-svg';
import Bell from 'lucide-react-native/dist/esm/icons/bell';
import { sf, sp } from '../../utils/normalize';

const SURFACE = '#374151';

const toastStyles = StyleSheet.create({
  // 좌우 여백 안에서 글 길이만큼만 차지해 양옆 버튼을 덮지 않는다.
  row: {
    width: '100%',
    paddingHorizontal: sf(16),
    marginTop: sf(8),
    alignItems: 'center',
  },
  // 짙은 면이라 그림자 없이도 흰 화면과 구분된다.
  container: {
    maxWidth: '100%',
    minHeight: sf(44),
    paddingVertical: sf(12),
    paddingHorizontal: sf(20),
    borderRadius: sf(22),
    backgroundColor: SURFACE,
    alignItems: 'center',
    flexDirection: 'row',
    gap: sf(10),
  },
  containerWithIcon: {
    paddingLeft: sf(14),
    paddingRight: sf(18),
  },
  textGroup: {
    flexShrink: 1,
  },
  // 제목은 굵기로, 설명은 크기와 옅은 색으로 위계를 만든다.
  text: {
    color: '#FFFFFF',
    fontSize: sp(15),
    fontFamily: 'Pretendard-SemiBold',
    letterSpacing: -0.2,
    lineHeight: sp(20),
    fontVariant: ['tabular-nums'],
  },
  subText: {
    marginTop: sf(2),
    color: '#E5E7EB',
    fontSize: sp(13),
    fontFamily: 'Pretendard-Regular',
    lineHeight: sp(18),
    fontVariant: ['tabular-nums'],
  },
  action: {
    marginLeft: sf(6),
    color: '#FFFFFF',
    fontSize: sp(14),
    fontFamily: 'Pretendard-Bold',
    lineHeight: sp(20),
    textDecorationLine: 'underline',
  },
});

/** 채운 동그라미에 바탕색으로 표시를 새긴다. 색과 모양이 함께 달라 색만으로 구분하지 않는다. */
const StatusMark = ({ kind }: { kind: 'success' | 'error' }) => (
  <Svg width={sf(20)} height={sf(20)} viewBox="0 0 24 24" fill="none">
    <Circle
      cx={12}
      cy={12}
      r={11}
      fill={kind === 'success' ? '#4ADE80' : '#FCA5A5'}
    />
    <Path
      d={kind === 'success' ? 'm8 12.2 2.8 2.8 5.2-5.6' : 'M12 7.2v5.6M12 16.6h.01'}
      stroke={SURFACE}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

type ToastCardProps = {
  text1?: string;
  text2?: string;
  icon?: React.ReactNode;
  /** 누를 수 있는 토스트의 오른쪽 글자. 이것이 있을 때만 눌린다. */
  actionLabel?: string;
  onPress?: () => void;
  isError?: boolean;
};

/**
 * 누를 수 있는지는 actionLabel로 정한다. 라이브러리가 onPress를 안 넘긴 토스트에도
 * 빈 함수를 채워 주므로 onPress만 보고는 알 수 없다.
 */
const ToastCard = ({
  text1,
  text2,
  icon,
  actionLabel,
  onPress,
  isError = false,
}: ToastCardProps) => {
  // 라이브러리의 슬라이드(스프링, 튕김)는 props로 못 바꾸므로, 본체를 부드럽게 나타나게 해
  // 튕김이 도드라지지 않게 한다. 네이티브 드라이버라 JS 스레드가 바빠도 끊기지 않는다.
  // 애니메이션 줄이기를 켠 휴대폰에서는 처음부터 다 나타난 모습으로 둔다.
  const reduceMotion = useReducedMotion();
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(enter, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, reduceMotion]);

  const enterStyle = {
    opacity: enter,
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [-10, 0],
        }),
      },
      {
        scale: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  };

  const cardStyle = [
    toastStyles.container,
    icon ? toastStyles.containerWithIcon : null,
  ];
  const content = (
    <>
      {icon}
      <View style={toastStyles.textGroup}>
        <Text style={toastStyles.text}>{text1 ?? ''}</Text>
        {text2 ? <Text style={toastStyles.subText}>{text2}</Text> : null}
      </View>
      {actionLabel ? (
        <Text style={toastStyles.action}>{actionLabel}</Text>
      ) : null}
    </>
  );

  return (
    <Animated.View
      style={[toastStyles.row, enterStyle]}
      pointerEvents="box-none"
    >
      {actionLabel ? (
        <TouchableOpacity
          style={cardStyle}
          onPress={onPress}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
        >
          {content}
        </TouchableOpacity>
      ) : (
        <View
          style={cardStyle}
          accessible
          accessibilityRole={isError ? 'alert' : undefined}
          accessibilityLiveRegion={isError ? 'assertive' : 'polite'}
        >
          {content}
        </View>
      )}
    </Animated.View>
  );
};

export const toastConfig: ToastConfig = {
  error: ({ text1, text2 }) => (
    <ToastCard
      text1={text1}
      text2={text2}
      icon={<StatusMark kind="error" />}
      isError
    />
  ),
  success: ({ text1, text2, onPress, props }) => (
    <ToastCard
      text1={text1}
      text2={text2}
      icon={<StatusMark kind="success" />}
      actionLabel={props?.actionLabel}
      onPress={onPress}
    />
  ),
  // 단순 안내는 표식 없이 글만, 누를 수 있는 알림은 종 표식과 함께 보여 준다.
  info: ({ text1, text2, onPress, props }) => (
    <ToastCard
      text1={text1}
      text2={text2}
      icon={
        props?.actionLabel ? (
          <Bell size={sf(20)} color="#FFFFFF" strokeWidth={2} />
        ) : undefined
      }
      actionLabel={props?.actionLabel}
      onPress={onPress}
    />
  ),
};
