import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {
  CATEGORY_NAMES,
  resolveCategoryId,
  type Place,
} from '../TimelineItem';
import {
  CATEGORY_COLORS,
  styles as itemStyles,
} from '../TimelineItem.styles';
import {
  styles,
  MINUTE_HEIGHT,
  MIN_ITEM_HEIGHT,
  GRID_TOP_OFFSET,
} from '../../screens/ItineraryEditorScreen.styles';
import { timeToMinutes } from '../../../../utils/timeUtils';
import { FIXED_SLOT_TEXT_SCALE } from '../../../../utils/textScale';
import { PREVIEW_SPRING_CONFIG } from './editorConstants';

interface AnimatedPlacementPreviewProps {
  pendingPlace?: Omit<Place, 'startTime' | 'endTime'> | null;
  previewStartTime?: string | null;
  previewEndTime?: string | null;
  offsetMinutes: number;
  isDragging?: boolean;
  onConfirm?: () => void;
}

const AnimatedPlacementPreview: React.FC<AnimatedPlacementPreviewProps> =
  React.memo(
    ({
      pendingPlace,
      previewStartTime,
      previewEndTime,
      offsetMinutes,
      isDragging = false,
      onConfirm,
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

      const categoryId = resolveCategoryId(pendingPlace);
      const color =
        CATEGORY_COLORS[categoryId as keyof typeof CATEGORY_COLORS] ||
        CATEGORY_COLORS[4];
      const isCompact =
        startMin !== null && endMin !== null && endMin - startMin < 30;
      const timeText = (
        <Text
          style={styles.previewBannerTime}
          numberOfLines={1}
          maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
        >
          {previewStartTime?.slice(0, 5)} ~ {previewEndTime?.slice(0, 5)}
        </Text>
      );

      return (
        <Animated.View
          style={[
            styles.previewBanner,
            isCompact && styles.previewBannerCompact,
            animatedStyle,
          ]}
          pointerEvents={isDragging ? 'none' : 'box-none'}
        >
          {/* 끄는 동안 이름과 시간은 손끝의 카드가 보여 준다. */}
          {!isDragging && (
            <>
              {isCompact ? (
                // 한 줄뿐이라 정하고 있는 시간만 둔다. 이름은 위쪽 안내 띠에 있다.
                timeText
              ) : (
                <View style={styles.previewBannerInfo}>
                  <View style={styles.previewBannerMetaRow}>
                    <View
                      style={[
                        itemStyles.badge,
                        { backgroundColor: color.badgeBg },
                      ]}
                    >
                      <Text
                        style={[
                          itemStyles.badgeText,
                          { color: color.badgeText },
                        ]}
                        maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                      >
                        {CATEGORY_NAMES[categoryId] || pendingPlace.type}
                      </Text>
                    </View>
                    {timeText}
                  </View>
                  <Text
                    style={styles.previewBannerName}
                    numberOfLines={1}
                    maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                  >
                    {pendingPlace.name}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                onPress={onConfirm}
                style={[
                  styles.previewBannerActionButton,
                  isCompact && styles.previewBannerActionButtonCompact,
                ]}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="여기에 놓기"
                hitSlop={isCompact ? 10 : 8}
              >
                <Text
                  style={[
                    styles.previewBannerActionText,
                    isCompact && styles.previewBannerActionTextCompact,
                  ]}
                  maxFontSizeMultiplier={FIXED_SLOT_TEXT_SCALE}
                >
                  여기에 놓기
                </Text>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      );
    },
  );
AnimatedPlacementPreview.displayName = 'AnimatedPlacementPreview';

export default AnimatedPlacementPreview;
