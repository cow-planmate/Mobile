import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';
import { formatPeriod } from '../../../utils/timeUtils';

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
}: {
  label: string;
  value: string;
  onEdit?: () => void;
}) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value} numberOfLines={2}>
      {value}
    </Text>
    {onEdit && (
      <TouchableOpacity
        onPress={onEdit}
        style={styles.editButton}
        accessibilityRole="button"
        accessibilityLabel={`${label} 편집`}
      >
        <Text style={styles.editText}>편집</Text>
      </TouchableOpacity>
    )}
  </View>
);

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
  const period = formatPeriod(startDate, endDate) || '미지정';
  const pax =
    `성인 ${adultCount}명` + (childCount > 0 ? `, 어린이 ${childCount}명` : '');

  return (
    <PopupModal
      visible={visible}
      title="일정 정보"
      onClose={onClose}
      footer={null}
    >
      {/* 고칠 수 있는 줄은 제목과 기간뿐이다. 모든 줄이 눌리는 것처럼 말하면
          여행지와 인원을 눌러 보고 반응이 없어 헷갈린다. */}
      <Text style={styles.guide}>
        일정 제목과 기간은 편집을 눌러 바꿀 수 있어요.
      </Text>

      <View style={styles.list}>
        <Row label="일정 제목" value={planName} onEdit={onEditName} />
        <Row label="여행지" value={destination} />
        <Row label="기간" value={period} onEdit={onEditPeriod} />
        <Row label="인원" value={pax} />
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  editButton: {
    minHeight: normalize(44),
    minWidth: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(10),
  },
  editText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.primary,
  },
  guide: {
    marginHorizontal: normalize(20),
    marginBottom: normalize(10),
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  // 시안: 네 줄이 연한 회색 상자 하나 안에 선 없이 선다.
  list: {
    marginHorizontal: normalize(16),
    marginBottom: normalize(18),
    paddingVertical: normalize(4),
    paddingLeft: normalize(16),
    paddingRight: normalize(6),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(56),
  },
  label: {
    width: normalize(72),
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  value: {
    flex: 1,
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
});
