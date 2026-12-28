import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import CircleAlert from 'lucide-react-native/dist/esm/icons/circle-alert';
import { CATEGORY_NAMES, resolveCategoryId, type Place } from './TimelineItem';
import { CATEGORY_COLORS } from './TimelineItem.styles';
import { FIXED_SLOT_TEXT_SCALE } from '../../../utils/textScale';

const FONTS = {
  bold: 'Pretendard-Bold',
};

const WIDTH = 210;
const HEIGHT = 64;
/** 카드 아랫변과 손끝 사이. 손가락과 점선 자리가 카드에 가리지 않게 위로 띄운다. */
const LIFT_ABOVE = 24;

interface PlaceDragGhostProps {
  /** 집힌 장소. 없으면 아무것도 그리지 않는다. */
  place: Omit<Place, 'startTime' | 'endTime'> | null;
  /** 지금 손을 떼면 놓일 시간. 시간표 밖이면 없다. */
  startTime?: string | null;
  endTime?: string | null;
  /** 그날 비켜설 빈 시간조차 없는가. */
  blocked?: boolean;
  /** 손끝의 화면 좌표. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** 들려 있는 정도(0이 놓임, 1이 들림). 집고 놓을 때 이 값만 움직인다. */
  lift: SharedValue<number>;
}

/**
 * 시트에서 집은 장소가 손끝에 들려 시간표로 따라가는 카드.
 *
 * 집은 자리는 흐려지기만 하고 손끝에는 아무것도 없었다. 어디로 가져가는
 * 중인지가 점선 하나로만 남아, 놓기 전까지 무엇을 옮기는지 보이지 않았다.
 *
 * 놓이면 될 시간표 블록과 같은 모양을 입는다 - 갈래 이름표와 시간, 그 아래 이름.
 * 놓일 시간과 놓을 수 없다는 안내도 여기에만 적어, 눈이 손끝에 머물게 한다.
 * 사진을 얹은 목록 카드 모양으로 들면 무엇으로 바뀔지가 손에 남지 않는다.
 * 떠 있는 상태라 블록과 달리 그림자를 얹어 아래 블록과 구분한다.
 *
 * 손끝 좌표는 화면 기준으로 들어오고 이 카드는 화면 맨 위 겹에 그대로
 * 얹히므로, 자리를 옮겨 적을 것 없이 받은 값을 그대로 쓴다.
 *
 * 손가락을 먹지 않는다 - 끌기는 원래대로 아래 목록의 제스처가 맡는다.
 */
export default function PlaceDragGhost({
  place,
  startTime,
  endTime,
  blocked = false,
  x,
  y,
  lift,
}: PlaceDragGhostProps) {
  const style = useAnimatedStyle(() => ({
    opacity: lift.value,
    transform: [
      { translateX: x.value - WIDTH / 2 },
      { translateY: y.value - HEIGHT - LIFT_ABOVE },
      // 놓는 순간 살짝 오므라들며 사라진다.
      { scale: 0.9 + 0.1 * lift.value },
    ],
  }));

  if (!place) return null;

  const categoryId = resolveCategoryId(place);
  const color =
    CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS] ||
    CATEGORY_COLORS[4];

  return (
    <Animated.View
      testID="place-drag-ghost"
      pointerEvents="none"
      style={[styles.root, blocked && styles.rootBlocked, style]}
    >
      <View style={styles.metaRow}>
        <View style={[styles.badge, { backgroundColor: color.badgeBg }]}>
          <Text
            style={[styles.badgeText, { color: color.badgeText }]}
            maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          >
            {CATEGORY_NAMES[categoryId] || place.type}
          </Text>
        </View>
        {blocked ? (
          <View style={styles.blockedRow}>
            <CircleAlert size={14} color="#DC2626" strokeWidth={2} />
            <Text
              style={styles.blockedText}
              numberOfLines={1}
              maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
            >
              빈 시간이 없어요
            </Text>
          </View>
        ) : startTime && endTime ? (
          <Text
            style={styles.time}
            numberOfLines={1}
            maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          >
            {startTime.slice(0, 5)} ~ {endTime.slice(0, 5)}
          </Text>
        ) : null}
      </View>
      <Text
        style={styles.name}
        numberOfLines={1}
        maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
      >
        {place.name}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: WIDTH,
    height: HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    // 흰 블록 위를 지날 때 구분은 그림자가 맡는다.
    ...{
      shadowColor: '#1A1A1A',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    zIndex: 900,
  },
  rootBlocked: {
    borderColor: '#DC2626',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 6,
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
  time: {
    flexShrink: 1,
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: '#1344FF',
    fontVariant: ['tabular-nums'],
  },
  blockedRow: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  blockedText: {
    flexShrink: 1,
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: '#DC2626',
  },
  name: {
    marginTop: 3,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FONTS.bold,
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
});
