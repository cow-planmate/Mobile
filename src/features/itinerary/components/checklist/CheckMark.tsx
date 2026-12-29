import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Check from 'lucide-react-native/dist/esm/icons/check';
import { normalize } from '../../../../utils/normalize';
import { COLORS } from './ChecklistSheet.styles';

const CHECK_MS = 180;
const MARK_SIZE = normalize(15);

/** 체크 칸 안을 채우는 색 면과 체크 표시. 체크하면 왼쪽부터 그려지듯 드러난다. */
export default function CheckMark({ checked }: { checked: boolean }) {
  const progress = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(checked ? 1 : 0, {
      duration: CHECK_MS,
      easing: Easing.out(Easing.quad),
    });
  }, [checked, progress]);

  const fillStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const markStyle = useAnimatedStyle(() => ({
    width: MARK_SIZE * progress.value,
  }));

  return (
    <Animated.View style={[styles.fill, fillStyle]}>
      <View style={styles.holder}>
        <Animated.View style={[styles.mark, markStyle]}>
          <Check size={MARK_SIZE} color={COLORS.white} strokeWidth={3} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // 체크 칸의 테두리까지 덮어 모서리에 흰 틈이 남지 않게 한다.
  fill: {
    position: 'absolute',
    top: -1.5,
    left: -1.5,
    right: -1.5,
    bottom: -1.5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(6),
    backgroundColor: COLORS.primary,
  },
  holder: {
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
  mark: {
    height: MARK_SIZE,
    overflow: 'hidden',
  },
});
