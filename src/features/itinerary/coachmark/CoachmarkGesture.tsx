import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';
import { CATEGORY_COLORS } from '../components/TimelineItem.styles';
import {
  HOUR_HEIGHT,
  MINUTE_HEIGHT,
  TIMELINE_BLOCK_LEFT,
  TIMELINE_BLOCK_RADIUS,
  TIMELINE_BLOCK_RIGHT,
} from '../screens/ItineraryEditorScreen.styles';
import type { CoachmarkDemo } from './coachmarkSteps';
import { resolveDemoTravel } from './demoTravel';
import type { CoachmarkRect } from './measureTarget';

const COLORS = {
  primary: '#1344FF',
  primaryPressed: '#0D34CC',
  primaryTint: '#F0F4FF',
  primarySurface: '#EFF6FF',
  sub: '#E8EDFF',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  pageGround: '#F1F3F5',
  white: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#646B78',
  textMuted: '#646B78',
  textTertiary: '#646B78',
  textLabel: '#4B5563',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderStrong: '#D1D5DB',
  disabled: '#E5E7EB',
  danger: '#CF2020',
};
/** 시간표에 놓인 관광지 블록과 같은 색. 흉내가 진짜와 달라 보이면 안 된다. */
const BLOCK = CATEGORY_COLORS[0];

/** 손가락 자국의 지름. 진짜 손끝만 하게 둔다 - 더 크면 짚은 것을 가린다. */
const DOT = 30;
/** 들려 가는 카드의 크기. 실제로 끌 때 손끝 위에 뜨는 카드와 같다. */
const CARD_W = 210;
const CARD_H = 64;
/** 카드 아랫변과 손끝 가운데 사이. 카드가 손가락에 가리지 않게 띄운다. */
const CARD_LIFT = 21;

/** 한 바퀴에 걸리는 시간(ms). 눌렀다 끌고 놓고 쉬는 데까지다. */
const CYCLE_MS = 2900;

/**
 * 한 바퀴 안에서 무엇이 언제 일어나는지(0이 시작, 1이 끝).
 *
 * 값 하나를 처음부터 끝까지 고르게 돌리고 나머지는 전부 여기서 갈라 쓴다.
 * 애니메이션 여럿을 줄지어 붙이면 네이티브로 넘긴 구간과 아닌 구간이 섞여
 * 한 바퀴만 돌고 멈춘다.
 */
const PRESS_IN = 0.06;
const DRAG_FROM = 0.2;
const DRAG_TO = 0.62;
const FADE_FROM = 0.78;
const FADE_TO = 0.88;

interface CoachmarkGestureProps {
  /** 짚어 준 자리(안내가 그려지는 판 기준). */
  rect: CoachmarkRect;
  demo: CoachmarkDemo;
  /**
   * 함께 밝혀 둔 자리. carry는 여기 안에 놓인다 - 놓일 곳을 픽셀로 못 박지 않고
   * 밝힌 시간표에서 잡으므로 위쪽 영역이 바뀌어도 시간표 안에 떨어진다.
   */
  landing?: CoachmarkRect | null;
}

/**
 * 짚어 준 자리 위에서 손짓을 되풀이해 보여 준다.
 *
 * 글로만 '끌어올리면'이라고 적어 두면 어디를 잡아 어느 쪽으로 끄는 것인지가
 * 남지 않는다. 손가락만 움직이는 것으로도 모자란 자리가 있어, 끌려가는 것과
 * 그래서 어떻게 되는지까지 보여 준다.
 *
 * - carry: 카드를 들고 올라가 시간표에 놓이는 것까지
 * - grow: 손잡이를 끈 만큼 그 자리가 옅게 늘어나는 것까지
 * - point: 손가락만
 *
 * 손가락을 먹지 않는다. 이 겹은 그림일 뿐이고, 짚어 준 것은 그대로 눌린다.
 */
export default function CoachmarkGesture({
  rect,
  demo,
  landing = null,
}: CoachmarkGestureProps) {
  // 기기에서 '동작 줄이기'를 켠 사람에게는 움직이지 않는다.
  const [reduceMotion, setReduceMotion] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled?.())
      .then(enabled => {
        if (alive) setReduceMotion(!!enabled);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;

    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: CYCLE_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, progress]);

  /** 손가락이 처음 놓이는 자리. */
  const start = useMemo(
    () => ({
      left: rect.x + rect.width * demo.fromX - DOT / 2,
      top: rect.y + rect.height * demo.fromY - DOT / 2,
    }),
    [rect, demo],
  );

  /** 끌려가는 거리와 놓이는 자리. 잰 자리와 시간표 눈금에서 정한다. */
  const trip = useMemo(
    () =>
      resolveDemoTravel(demo, rect, landing, {
        minuteHeight: MINUTE_HEIGHT,
        hourHeight: HOUR_HEIGHT,
        blockLeft: TIMELINE_BLOCK_LEFT,
        blockRight: TIMELINE_BLOCK_RIGHT,
      }),
    [demo, rect, landing],
  );

  /** 끌려가는 길. 가운데를 빠르게, 끝을 느리게 - 진짜 손이 그렇게 움직인다. */
  const travel = useMemo(() => {
    const span = DRAG_TO - DRAG_FROM;
    const path = [
      { at: 0, gone: 0 },
      { at: DRAG_FROM, gone: 0 },
      { at: DRAG_FROM + span * 0.3, gone: 0.22 },
      { at: DRAG_FROM + span * 0.7, gone: 0.86 },
      { at: DRAG_TO, gone: 1 },
      { at: FADE_TO, gone: 1 },
      { at: 1, gone: 0 },
    ];
    return {
      inputRange: path.map(point => point.at),
      gone: path.map(point => point.gone),
      x: path.map(point => point.gone * trip.dx),
      y: path.map(point => point.gone * trip.dy),
    };
  }, [trip]);

  if (reduceMotion) return null;

  const moving = {
    transform: [
      {
        translateX: progress.interpolate({
          inputRange: travel.inputRange,
          outputRange: travel.x,
        }),
      },
      {
        translateY: progress.interpolate({
          inputRange: travel.inputRange,
          outputRange: travel.y,
        }),
      },
    ],
  };

  /** 카드는 놓이는 순간 손에서 떠난다 - 그때부터는 놓인 자리가 대신 보인다. */
  const carriedOpacity = progress.interpolate({
    inputRange: [0, PRESS_IN, DRAG_TO, DRAG_TO + 0.06],
    outputRange: [0, 1, 1, 0],
  });
  /** 놓을 자리는 시간표에 가까워지면 나타나고, 놓는 순간 블록으로 바뀐다. */
  const landingOpacity = progress.interpolate({
    inputRange: [
      0,
      DRAG_FROM + (DRAG_TO - DRAG_FROM) * 0.5,
      DRAG_FROM + (DRAG_TO - DRAG_FROM) * 0.7,
      DRAG_TO,
      DRAG_TO + 0.06,
    ],
    outputRange: [0, 0, 1, 1, 0],
  });
  const droppedOpacity = progress.interpolate({
    inputRange: [0, DRAG_TO, DRAG_TO + 0.06, FADE_FROM, FADE_TO],
    outputRange: [0, 0, 1, 1, 0],
  });

  const cardAt = {
    left: start.left + DOT / 2 - CARD_W / 2,
    top: start.top + DOT / 2 - CARD_LIFT - CARD_H,
  };

  // 늘어나는 자리는 점선 상자를 제 크기로 그려 두고 잘린 창 안에서 밀어 보인다.
  // 높이를 눌러 펴면 점선과 모서리가 함께 찌그러진다.
  const grow = Math.abs(trip.dy);

  return (
    <>
      {/* 끈 만큼 늘어날 자리. 장소를 놓을 자리와 같은 점선 상자로 보여 준다. */}
      {demo.kind === 'grow' && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.grow,
            {
              left: rect.x,
              top: trip.dy < 0 ? rect.y - grow : rect.y + rect.height,
              width: rect.width,
              height: grow,
              opacity: progress.interpolate({
                inputRange: [0, PRESS_IN, FADE_FROM, FADE_TO],
                outputRange: [0, 1, 1, 0],
              }),
            },
          ]}
        >
          <Animated.View
            style={[
              styles.landing,
              styles.fill,
              {
                transform: [
                  {
                    translateY: progress.interpolate({
                      inputRange: travel.inputRange,
                      outputRange: travel.gone.map(
                        gone => (trip.dy < 0 ? 1 : -1) * grow * (1 - gone),
                      ),
                    }),
                  },
                ],
              },
            ]}
          />
        </Animated.View>
      )}

      {/* 놓을 자리. 실제로 끌 때와 같은 점선 상자다. */}
      {demo.kind === 'carry' && !!trip.drop && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.landing,
            {
              left: trip.drop.x,
              top: trip.drop.y,
              width: trip.drop.width,
              height: trip.drop.height,
              opacity: landingOpacity,
            },
          ]}
        />
      )}

      {/* 놓이는 자리. 손이 떠난 뒤에 자리를 이어받는다. */}
      {demo.kind === 'carry' && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.dropped,
            // 놓일 자리를 알면 진짜 한 시간짜리 블록 크기로, 모르면 카드 크기로 그린다.
            trip.drop
              ? {
                  left: trip.drop.x,
                  top: trip.drop.y,
                  width: trip.drop.width,
                  height: trip.drop.height,
                }
              : { left: cardAt.left + trip.dx, top: cardAt.top + trip.dy },
            { opacity: droppedOpacity },
          ]}
        >
          <View style={styles.badgeRow}>
            <View style={styles.badge} />
            <View style={styles.timeLine} />
          </View>
          <View style={[styles.nameLine, styles.droppedName]} />
        </Animated.View>
      )}

      {/* 들려 가는 카드. 손가락과 같은 길을 같은 속도로 간다. */}
      {demo.kind === 'carry' && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.card,
            cardAt,
            {
              opacity: carriedOpacity,
            },
            moving,
          ]}
        >
          <View style={styles.badgeRow}>
            <View style={styles.badge} />
            <View style={[styles.timeLine, styles.cardTime]} />
          </View>
          <View style={[styles.nameLine, styles.cardName]} />
        </Animated.View>
      )}

      <Animated.View
        testID="coachmark-gesture"
        pointerEvents="none"
        style={[
          styles.root,
          start,
          {
            opacity: progress.interpolate({
              inputRange: [0, PRESS_IN, FADE_FROM, FADE_TO, 1],
              outputRange: [0, 1, 1, 0, 0],
            }),
          },
          moving,
        ]}
      >
        {/* 눌리는 순간 번지는 테두리. 손끝이 닿았다는 것만 알리고 사라진다. */}
        <Animated.View
          style={[
            styles.halo,
            {
              opacity: progress.interpolate({
                inputRange: [0, PRESS_IN, DRAG_FROM],
                outputRange: [0.5, 0.35, 0],
              }),
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [0, PRESS_IN, DRAG_FROM],
                    outputRange: [0.5, 1.2, 1.9],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.dot,
            {
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [0, PRESS_IN, DRAG_FROM],
                    outputRange: [0.8, 1.06, 1],
                  }),
                },
              ],
            },
          ]}
        />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  halo: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DOT / 2,
    backgroundColor: COLORS.primary,
  },
  card: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    width: 40,
    height: 18,
    borderRadius: 6,
    backgroundColor: BLOCK.badgeBg,
  },
  timeLine: {
    width: 84,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.borderStrong,
  },
  cardTime: {
    backgroundColor: '#B8C7FF',
  },
  nameLine: {
    height: 10,
    borderRadius: 4,
    backgroundColor: COLORS.borderStrong,
  },
  cardName: {
    width: '62%',
  },
  droppedName: {
    width: '46%',
  },
  // 놓이는 블록은 시간표의 진짜 블록과 같은 모양이다.
  dropped: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    gap: 9,
    padding: 12,
    borderRadius: TIMELINE_BLOCK_RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  landing: {
    position: 'absolute',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: '#DBE3FA',
  },
  fill: {
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
  },
  grow: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
