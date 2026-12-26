import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

import PopupModal from '../../../components/common/PopupModal';
import { styles } from './PaxModal.styles';

type PaxModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (pax: { adults: number; children: number }) => void;
  initialAdults: number;
  initialChildren: number;
  onDone?: () => void;
};

const PaxCounter = ({
  label,
  subtitle,
  count,
  onIncrease,
  onDecrease,
  minValue,
}: {
  label: string;
  subtitle?: string;
  count: number;
  onIncrease: () => void;
  onDecrease: () => void;
  minValue: number;
}) => (
  <View style={styles.counterRow}>
    <View style={styles.counterLabelContainer}>
      <Text style={styles.counterLabel}>{label}</Text>
      {subtitle && <Text style={styles.counterSubLabel}>{subtitle}</Text>}
    </View>
    <View style={styles.counterControls}>
      <TouchableOpacity
        style={[
          styles.counterButton,
          count <= minValue && styles.counterButtonDisabled,
        ]}
        onPress={onDecrease}
        disabled={count <= minValue}
        activeOpacity={0.7}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={`${label} 줄이기`}
        accessibilityState={{ disabled: count <= minValue }}
      >
        <Text
          style={[
            styles.counterGlyph,
            count <= minValue && styles.counterGlyphDisabled,
          ]}
        >
          −
        </Text>
      </TouchableOpacity>
      <Text style={styles.counterValue} accessibilityLabel={`${count}명`}>
        {count}
      </Text>
      <TouchableOpacity
        style={styles.counterButton}
        onPress={onIncrease}
        activeOpacity={0.7}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={`${label} 늘리기`}
      >
        <Text style={styles.counterGlyph}>+</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export default function PaxModal({
  visible,
  onClose,
  onConfirm,
  initialAdults,
  initialChildren,
  onDone,
}: PaxModalProps) {
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);

  useEffect(() => {
    if (visible) {
      setAdults(initialAdults);
      setChildren(initialChildren);
    }
  }, [visible, initialAdults, initialChildren]);

  // 완료를 눌렀을 때만 정해진다. 닫기·배경·뒤로 가기는 바꾸던 것을 버린다.
  const handleDone = () => {
    onConfirm({ adults, children });
    onDone?.();
  };

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="인원 선택"
      footerDivider
      onClose={onClose}
      onDone={handleDone}
    >
      <View style={styles.counterSection}>
        <PaxCounter
          label="성인"
          subtitle="만 18세 이상"
          count={adults}
          onIncrease={() => setAdults(adults + 1)}
          onDecrease={() => setAdults(Math.max(1, adults - 1))}
          minValue={1}
        />
        <View style={styles.divider} />
        <PaxCounter
          label="어린이"
          subtitle="만 17세 이하"
          count={children}
          onIncrease={() => setChildren(children + 1)}
          onDecrease={() => setChildren(Math.max(0, children - 1))}
          minValue={0}
        />
      </View>
    </PopupModal>
  );
}
