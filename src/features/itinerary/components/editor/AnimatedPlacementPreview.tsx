import React, { useEffect, useMemo, useRef } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import type { Place } from '../TimelineItem';
import {
  styles,
  MINUTE_HEIGHT,
  MIN_ITEM_HEIGHT,
  GRID_TOP_OFFSET,
} from '../../screens/ItineraryEditorScreen.styles';
import { timeToMinutes } from '../../../../utils/timeUtils';
import { PREVIEW_SPRING_CONFIG } from './editorConstants';

interface AnimatedPlacementPreviewProps {
  pendingPlace?: Omit<Place, 'startTime' | 'endTime'> | null;
  previewStartTime?: string | null;
  previewEndTime?: string | null;
  offsetMinutes: number;
}

const AnimatedPlacementPreview: React.FC<AnimatedPlacementPreviewProps> =
  React.memo(
    ({
      pendingPlace,
      previewStartTime,
      previewEndTime,
      offsetMinutes,
    }) => {
      const startMin = previewStartTime
        ? timeToMinutes(previewStartTime)
        : null;
      const endMin = previewEndTime ? timeToMinutes(previewEndTime) : null;

      const targetTop = useMemo(() => {
        if (startMin === null) return null;
        return (startMin - offsetMinutes) * MINUTE_HEIGHT + GRID_TOP_OFFSET;
      }, [startMin, offsetMinutes]);

      const targetHeight = useMemo(() => {
        if (startMin === null || endMin === null) return MIN_ITEM_HEIGHT;
        return Math.max((endMin - startMin) * MINUTE_HEIGHT, MIN_ITEM_HEIGHT);
      }, [startMin, endMin]);

      const animTop = useSharedValue(targetTop ?? GRID_TOP_OFFSET);
      const animHeight = useSharedValue(targetHeight);
      const animOpacity = useSharedValue(0);
      const animScale = useSharedValue(0.96);
      const prevPlaceRef = useRef(pendingPlace);

      useEffect(() => {
        if (!pendingPlace) {
          animOpacity.value = withTiming(0, { duration: 120 });
          animScale.value = withTiming(0.96, { duration: 120 });
          return;
        }

        const isNewPlace = prevPlaceRef.current !== pendingPlace;
        prevPlaceRef.current = pendingPlace;

        if (targetTop !== null) {
          if (isNewPlace || animOpacity.value === 0) {
            animTop.value = targetTop;
            animHeight.value = targetHeight;
            animOpacity.value = withTiming(1, {
              duration: 160,
              easing: Easing.out(Easing.cubic),
            });
            animScale.value = withSpring(1, PREVIEW_SPRING_CONFIG);
          } else {
            animTop.value = withSpring(targetTop, PREVIEW_SPRING_CONFIG);
            animHeight.value = withSpring(targetHeight, PREVIEW_SPRING_CONFIG);
            animOpacity.value = withTiming(1, { duration: 120 });
            animScale.value = withSpring(1, PREVIEW_SPRING_CONFIG);
          }
        } else {
          animOpacity.value = withTiming(0, { duration: 120 });
          animScale.value = withTiming(0.96, { duration: 120 });
        }
      }, [
        pendingPlace,
        targetTop,
        targetHeight,
        animTop,
        animHeight,
        animOpacity,
        animScale,
      ]);

      const animatedStyle = useAnimatedStyle(() => ({
        top: animTop.value,
        height: animHeight.value,
        opacity: animOpacity.value,
        transform: [{ scale: animScale.value }],
      }));

      if (!pendingPlace) return null;
      if (targetTop === null) return null;

      // 이름과 시간은 손끝의 카드가 보여 준다.
      return (
        <Animated.View
          testID="placement-preview"
          style={[styles.previewBanner, animatedStyle]}
          pointerEvents="none"
        />
      );
    },
  );
AnimatedPlacementPreview.displayName = 'AnimatedPlacementPreview';

export default AnimatedPlacementPreview;
