import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Touch from '../../../components/ui/Touch';
import PopupModal from '../../../components/modals/PopupModal';
import { normalize } from '../../../utils/normalize';
import { useTextScale } from '../../../utils/textScale';
import { formatShortMonthDayWeekday } from '../../../utils/timeUtils';

const LABEL_WIDTH = normalize(68);

type PlanInfoModalProps = {
  visible: boolean;
  onClose: () => void;
  planName: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  adultCount: number;
  childCount: number;
  onEditName?: () => void;
  onEditPeriod?: () => void;
};

const Row = ({
  label,
  value,
  onEdit,
  last = false,
}: {
  label: string;
  value: string;
  onEdit?: () => void;
  last?: boolean;
}) => (
  <View style={styles.row}>
    <Text style={[styles.label, { width: LABEL_WIDTH * useTextScale() }]}>
      {label}
    </Text>
    <Text style={styles.value} numberOfLines={2}>
      {value}
    </Text>
    {onEdit && (
      <Touch
        onPress={onEdit}
        style={styles.editButton}
        accessibilityRole="button"
        accessibilityLabel={`${label} 수정`}
      >
        <Text style={styles.editText}>수정</Text>
      </Touch>
    )}
    {!last && <View style={styles.divider} />}
  </View>
);

/** 1.6(수) ~ 1.9(토). 당일치기는 날짜 하나만 쓴다. */
const toPeriod = (startDate?: string, endDate?: string) => {
  const start = formatShortMonthDayWeekday(startDate);
  const end = formatShortMonthDayWeekday(endDate);
  if (!start) return '미정';
  return end && end !== start ? `${start} ~ ${end}` : start;
};

export default function PlanInfoModal({
  visible,
  onClose,
  planName,
  destination,
  startDate,
  endDate,
  adultCount,
  childCount,
  onEditName,
  onEditPeriod,
}: PlanInfoModalProps) {
  const pax =
    `성인 ${adultCount}명` + (childCount > 0 ? `, 어린이 ${childCount}명` : '');

  return (
    <PopupModal
      visible={visible}
      title="일정 정보"
      titleSize="small"
      compactHeader
      onClose={onClose}
      footer={null}
    >
      <View style={styles.list}>
        <Row label="일정 이름" value={planName} onEdit={onEditName} />
        <Row label="여행지" value={destination} />
        <Row
          label="기간"
          value={toPeriod(startDate, endDate)}
          onEdit={onEditPeriod}
        />
        <Row label="인원" value={pax} last />
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: normalize(4),
    paddingBottom: normalize(8),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(56),
    paddingVertical: normalize(8),
    paddingHorizontal: normalize(16),
  },
  divider: {
    position: 'absolute',
    left: normalize(16),
    right: normalize(16),
    bottom: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  label: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  value: {
    flex: 1,
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  editButton: {
    width: normalize(52),
    height: normalize(44),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  editText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
});
