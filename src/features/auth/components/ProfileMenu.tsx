import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Plus from 'lucide-react-native/dist/esm/icons/plus';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';

type RowIcon = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

/**
 * 프로필 탭의 행 묶음을 담는 흰 카드. 회색 바탕 위에 얇은 테두리로 올라온다.
 * title이 있으면 카드 바깥 위에 구역 이름을 작게 올린다.
 * 행 사이 구분선은 카드가 알아서 그려, 마지막 행에는 긋지 않는다.
 */
export function ProfileMenuCard({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const rows = React.Children.toArray(children);
  return (
    <View>
      {title ? (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, index) =>
          React.isValidElement<{ showDivider?: boolean }>(row)
            ? React.cloneElement(row, {
                showDivider: index < rows.length - 1,
              })
            : row,
        )}
      </View>
    </View>
  );
}

interface ProfileMenuRowProps {
  label: string;
  /** 왼쪽 이름 앞에 붙는 아이콘. */
  icon?: RowIcon;
  /** 오른쪽에 진하게 보여 줄 현재 값. */
  value?: string;
  /** 'muted'는 상태나 정보처럼 고른 값이 아닌 글을 옅게 쓴다. */
  valueTone?: 'default' | 'muted';
  /** 값이 없을 때 값 자리에 테두리 단추로 보여 줄 행동 문구. */
  emptyValue?: string;
  /** 없으면 누를 수 없는 정보 행이 된다. */
  onPress?: () => void;
  /** 누를 수 있어도 화살표를 숨긴다. 로그아웃처럼 다른 화면으로 가지 않는 행. */
  chevron?: boolean;
  accessibilityLabel?: string;
  /** ProfileMenuCard가 넣어 준다. 아래쪽 구분선을 그릴지. */
  showDivider?: boolean;
}

/**
 * 프로필 탭의 한 줄. 왼쪽 아이콘과 이름, 오른쪽 값, 맨 끝 화살표로 짠다.
 *
 * 취향·계정·도움이 모두 같은 줄을 써서, 어디를 눌러야 하는지 한 번 배우면 끝난다.
 */
export function ProfileMenuRow({
  label,
  icon: Icon,
  value,
  valueTone = 'default',
  emptyValue,
  onPress,
  chevron = true,
  accessibilityLabel,
  showDivider = false,
}: ProfileMenuRowProps) {
  const content = (
    <>
      {Icon ? (
        <Icon size={normalize(20)} color={'#4B5563'} strokeWidth={1.8} />
      ) : null}
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? (
        <Text
          style={[
            styles.rowValue,
            valueTone === 'muted' && styles.rowValueMuted,
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      ) : emptyValue ? (
        <View style={styles.addChip}>
          <Plus size={normalize(12)} color={'#1A1A1A'} strokeWidth={2.2} />
          <Text style={styles.addChipText}>{emptyValue}</Text>
        </View>
      ) : (
        <View style={styles.rowSpacer} />
      )}
      {onPress && chevron ? (
        <ChevronRight size={normalize(18)} color={'#9CA3AF'} strokeWidth={2} />
      ) : null}
      {showDivider ? <View style={styles.divider} /> : null}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Touch
      style={styles.row}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (value ? `${label}, ${value}` : label)
      }
    >
      {content}
    </Touch>
  );
}

/** 켜고 끄는 줄. 줄 전체가 스위치다. */
export function ProfileSwitchRow({
  label,
  description,
  value,
  onToggle,
  disabled = false,
  showDivider = false,
}: {
  label: string;
  description: string;
  value: boolean;
  onToggle: () => void;
  disabled?: boolean;
  /** ProfileMenuCard가 넣어 준다. */
  showDivider?: boolean;
}) {
  return (
    <Touch
      style={[styles.row, styles.switchRow]}
      onPress={onToggle}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled }}
    >
      <View style={styles.switchTexts}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.switchDescription}>{keepWords(description)}</Text>
      </View>
      <View style={[styles.switchTrack, value && styles.switchTrackOn]}>
        <View style={styles.switchThumb} />
      </View>
      {showDivider ? <View style={styles.divider} /> : null}
    </Touch>
  );
}

const styles = StyleSheet.create({
  title: {
    minHeight: normalize(32),
    marginTop: normalize(20),
    marginBottom: normalize(6),
    paddingHorizontal: normalize(4),
    textAlignVertical: 'center',
    lineHeight: normalize(32),
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  card: {
    overflow: 'hidden',
    borderRadius: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    minHeight: normalize(52),
    paddingHorizontal: normalize(16),
  },
  rowLabel: {
    flexShrink: 0,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  rowValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  rowValueMuted: {
    color: '#646B78',
  },
  switchRow: {
    minHeight: normalize(72),
    paddingVertical: normalize(12),
  },
  switchTexts: {
    flex: 1,
    gap: normalize(2),
  },
  switchDescription: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  switchTrack: {
    width: normalize(48),
    height: normalize(28),
    padding: normalize(3),
    alignItems: 'flex-start',
    borderRadius: normalize(14),
    backgroundColor: '#8B93A0',
  },
  switchTrackOn: {
    alignItems: 'flex-end',
    backgroundColor: '#1344FF',
  },
  switchThumb: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(11),
    backgroundColor: '#FFFFFF',
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
    height: normalize(28),
    marginLeft: 'auto',
    paddingHorizontal: normalize(10),
    borderRadius: normalize(8),
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  addChipText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#1A1A1A',
  },
  rowSpacer: {
    flex: 1,
  },
  divider: {
    position: 'absolute',
    left: normalize(16),
    right: normalize(16),
    bottom: 0,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
});
