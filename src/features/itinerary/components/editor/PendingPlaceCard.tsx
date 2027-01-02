import React, { useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import GripVertical from 'lucide-react-native/dist/esm/icons/grip-vertical';
import { CATEGORY_NAMES, resolveCategoryId, type Place } from '../TimelineItem';
import {
  CATEGORY_COLORS,
  COLORS,
  FONTS,
  styles as itemStyles,
} from '../TimelineItem.styles';
import { hapticTick } from '../../../../utils/haptics';
import { normalize } from '../../../../utils/normalize';
import { FIXED_SLOT_TEXT_SCALE } from '../../../../utils/textScale';

export const PENDING_CARD_HEIGHT = normalize(64);

type PendingPlace = Omit<Place, 'startTime' | 'endTime'>;

interface PendingPlaceCardProps {
  place: PendingPlace;
  /** 손끝에 들린 카드가 대신 보이는 동안 감춘다. */
  isHidden?: boolean;
  onPickUp: (place: PendingPlace, absoluteY: number, absoluteX: number) => void;
  onDrag: (absoluteY: number, absoluteX: number) => void;
  onDrop: (absoluteY: number, absoluteX: number) => void;
  onCancel: () => void;
}

/**
 * 짧게 누른 장소가 시간표 아래에서 기다리는 카드.
 *
 * 꾹 누르지 않아도 바로 끌린다. 시간표의 원하는 시간에 놓으면 그 자리에 담긴다.
 */
export default function PendingPlaceCard(props: PendingPlaceCardProps) {
  const { place, isHidden = false } = props;
  // 집는 순간 부모가 다시 그려져도 제스처를 새로 만들지 않는다. 새로 만들면
  // 진행 중이던 끌기가 끊긴다.
  const latest = useRef(props);
  latest.current = props;
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .onStart(e => {
          hapticTick();
          latest.current.onPickUp(
            latest.current.place,
            e.absoluteY,
            e.absoluteX,
          );
        })
        .onUpdate(e => latest.current.onDrag(e.absoluteY, e.absoluteX))
        .onEnd((e, success) => {
          if (success) latest.current.onDrop(e.absoluteY, e.absoluteX);
          else latest.current.onCancel();
        }),
    [],
  );

  const categoryId = resolveCategoryId(place);
  const color =
    CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS] ||
    CATEGORY_COLORS[4];

  return (
    <GestureDetector gesture={gesture}>
      <View
        testID="pending-place-card"
        style={[styles.card, isHidden && styles.hidden]}
        accessible
        accessibilityLabel={`${place.name}, 시간표로 끌어다 놓을 장소`}
      >
        <GripVertical size={normalize(22)} color="#4B5563" strokeWidth={2} />
        <View style={styles.info}>
          <View style={styles.metaRow}>
            <View style={[itemStyles.badge, { backgroundColor: color.badgeBg }]}>
              <Text
                style={[itemStyles.badgeText, { color: color.badgeText }]}
                maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
              >
                {CATEGORY_NAMES[categoryId] || place.type}
              </Text>
            </View>
            {!!place.address && (
              <Text
                style={styles.address}
                numberOfLines={1}
                maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
              >
                {place.address}
              </Text>
            )}
          </View>
          <Text
            style={styles.name}
            numberOfLines={1}
            maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
          >
            {place.name}
          </Text>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: PENDING_CARD_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    paddingLeft: normalize(10),
    paddingRight: normalize(14),
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: normalize(12),
    backgroundColor: COLORS.card,
  },
  hidden: {
    opacity: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  address: {
    flexShrink: 1,
    fontSize: normalize(12),
    fontFamily: FONTS.medium,
    color: '#4B5563',
  },
  name: {
    marginTop: normalize(3),
    fontSize: normalize(15),
    lineHeight: normalize(20),
    fontFamily: FONTS.bold,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
});
