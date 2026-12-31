import React, { useRef, useState } from 'react';
import {
  AccessibilityActionEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useDialogMotion } from '../../../../hooks/useDialogMotion';
import { useModalRootStyle } from '../../../../hooks/useModalRootStyle';
import { normalize } from '../../../../utils/normalize';
import SheetButton from './SheetButton';

const ITEM_HEIGHT = normalize(44);
const VISIBLE_ITEMS = 5;
const CENTER = Math.floor(VISIBLE_ITEMS / 2);
// 끝없이 도는 것처럼 보이도록 값을 되풀이하고, 멈출 때마다 가운데 묶음으로 돌아온다.
const CYCLES = 9;
const MIDDLE_CYCLE = Math.floor(CYCLES / 2);

const pad = (value: number) => String(value).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

type WheelProps = {
  label: string;
  unit: string;
  values: number[];
  value: number;
  onChange: (value: number) => void;
};

function Wheel({ label, unit, values, value, onChange }: WheelProps) {
  const scrollRef = useRef<ScrollView>(null);
  const [position, setPosition] = useState(
    () => MIDDLE_CYCLE * values.length + values.indexOf(value),
  );
  const [initialOffset] = useState(() => ({
    x: 0,
    y: (position - CENTER) * ITEM_HEIGHT,
  }));

  // 간격 하나로 맞추면 화면 배율의 소수점이 쌓여 아래로 갈수록 어긋나므로 멈출 자리를 모두 준다.
  const [snapOffsets] = useState(() =>
    Array.from(
      { length: CYCLES * values.length - VISIBLE_ITEMS + 1 },
      (_, index) => index * ITEM_HEIGHT,
    ),
  );

  const moveTo = (next: number) => {
    if (next === position) return;
    setPosition(next);
    onChange(values[next % values.length]);
  };

  const positionOf = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.min(
      CYCLES * values.length - 1,
      Math.max(
        0,
        Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT) + CENTER,
      ),
    );

  const scrollToPosition = (target: number, animated: boolean) =>
    scrollRef.current?.scrollTo({
      y: (target - CENTER) * ITEM_HEIGHT,
      animated,
    });

  const handleSettled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const settled = positionOf(event);
    const centered =
      MIDDLE_CYCLE * values.length + (settled % values.length);
    moveTo(settled);
    if (settled !== centered) {
      setPosition(centered);
      scrollToPosition(centered, false);
    }
  };

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    const step = event.nativeEvent.actionName === 'increment' ? 1 : -1;
    const index =
      (values.indexOf(value) + step + values.length) % values.length;
    const next = MIDDLE_CYCLE * values.length + index;
    moveTo(next);
    scrollToPosition(next, false);
  };

  return (
    <View
      style={styles.wheel}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: `${value}${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
    >
      <ScrollView
        ref={scrollRef}
        contentOffset={initialOffset}
        snapToOffsets={snapOffsets}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={event => moveTo(positionOf(event))}
        onMomentumScrollEnd={handleSettled}
      >
        {Array.from({ length: CYCLES * values.length }, (_, index) => {
          const distance = Math.abs(index - position);
          return (
            <View key={index} style={styles.item}>
              <Text
                style={[
                  styles.itemText,
                  distance === 1 && styles.itemNear,
                  distance === 0 && styles.itemSelected,
                ]}
              >
                {pad(values[index % values.length])}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

type ContentProps = {
  title: string;
  /** `09:00`처럼 시와 분만 있는 시각. */
  initialTime: string;
  onCancel: () => void;
  onConfirm: (time: string) => void;
};

function TimeWheelContent({
  title,
  initialTime,
  onCancel,
  onConfirm,
}: ContentProps) {
  const [initialHour, initialMinute] = initialTime.split(':').map(Number);
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  // 5분 단위가 아닌 시각이 이미 저장돼 있으면 그 값도 끼워 넣어 멋대로 바뀌지 않게 한다.
  const [minutes] = useState(() =>
    MINUTES.includes(initialMinute)
      ? MINUTES
      : [...MINUTES, initialMinute].sort((a, b) => a - b),
  );

  return (
    <View style={styles.card} accessibilityViewIsModal>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.wheels}>
        <View style={styles.band} />
        <Wheel
          label="시"
          unit="시"
          values={HOURS}
          value={hour}
          onChange={setHour}
        />
        <Text style={styles.colon}>:</Text>
        <Wheel
          label="분"
          unit="분"
          values={minutes}
          value={minute}
          onChange={setMinute}
        />
      </View>
      <View style={styles.buttons}>
        <SheetButton label="취소" variant="secondary" fill onPress={onCancel} />
        <SheetButton
          label="시간 선택"
          fill
          onPress={() => onConfirm(`${pad(hour)}:${pad(minute)}`)}
        />
      </View>
    </View>
  );
}

type Props = ContentProps & { visible: boolean };

export default function TimeWheelModal({ visible, ...content }: Props) {
  const { mounted, backdropStyle, cardStyle } = useDialogMotion(visible);
  const rootStyle = useModalRootStyle();
  // 닫히는 동안에는 부르는 쪽 값이 이미 비어 있어, 마지막에 보이던 시각을 그대로 둔다.
  const shown = useRef(content);
  if (visible) shown.current = content;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={content.onCancel}
    >
      <View style={[styles.root, rootStyle]}>
        <Animated.View style={[styles.backdrop, backdropStyle]} />
        <Animated.View style={[styles.frame, cardStyle]}>
          <TimeWheelContent key={shown.current.title} {...shown.current} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(28),
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  frame: {
    width: '100%',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: normalize(404),
    paddingTop: normalize(20),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
    borderRadius: normalize(20),
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    paddingLeft: normalize(4),
    letterSpacing: -0.3,
    fontSize: normalize(17),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  wheels: {
    flexDirection: 'row',
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    marginTop: normalize(12),
    marginBottom: normalize(16),
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ITEM_HEIGHT * CENTER,
    height: ITEM_HEIGHT,
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  wheel: { flex: 1 },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#B8BFC9',
  },
  itemNear: { color: '#8B93A0' },
  itemSelected: {
    fontSize: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  colon: {
    alignSelf: 'center',
    fontSize: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  buttons: {
    flexDirection: 'row',
    gap: normalize(8),
  },
});
