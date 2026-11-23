import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Logo from './Logo';
import { normalize } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';

// 로고 SVG의 가로세로 비율(viewBox 109x24).
const LOGO_RATIO = 24 / 109;
const LOGO_WIDTH_RATIO = 0.55;
const FADE_OUT_MS = 250;

interface BrandSplashProps {
  visible: boolean;
}

/**
 * 앱을 켜면 메인 화면 앞에 잠깐 보이는 시작 화면. 버튼은 없고, 로그인 정보를
 * 읽는 동안 앱 이름을 크게 보여 준 뒤 서서히 걷혀 메인이 나타난다.
 * 안드로이드 시스템 시작 화면(메인색 바탕)과 같은 바탕이라 끊김 없이 이어진다.
 */
export default function BrandSplash({ visible }: BrandSplashProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.setValue(1);
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduceMotion => {
        if (cancelled) return;
        if (reduceMotion) {
          setMounted(false);
          return;
        }
        Animated.timing(opacity, {
          toValue: 0,
          duration: FADE_OUT_MS,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && !cancelled) setMounted(false);
        });
      });
    return () => {
      cancelled = true;
    };
  }, [visible, opacity]);

  if (!mounted) return null;

  const logoWidth = width * LOGO_WIDTH_RATIO;

  return (
    <Animated.View
      style={[styles.container, { opacity }]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityLabel="planMate"
    >
      <StatusBar barStyle="light-content" />
      <Logo
        width={logoWidth}
        height={logoWidth * LOGO_RATIO}
        color={tokens.colors.white}
      />
      <Text style={[styles.tagline, { bottom: insets.bottom + normalize(48) }]}>
        함께 계획하고 떠나는 여행
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagline: {
    position: 'absolute',
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.white,
    opacity: 0.85,
    letterSpacing: -0.2,
  },
});
