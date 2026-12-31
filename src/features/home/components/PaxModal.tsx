import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import StepButton from '../../../components/ui/StepButton';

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
      <StepButton
        kind="minus"
        onPress={onDecrease}
        disabled={count <= minValue}
        accessibilityLabel={`${label} 줄이기`}
      />
      <Text style={styles.counterValue} accessibilityLabel={`${count}명`}>
        {count}
      </Text>
      <StepButton
        kind="plus"
        onPress={onIncrease}
        accessibilityLabel={`${label} 늘리기`}
      />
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
      title="인원 선택"
      titleSize="small"
      compactHeader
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
