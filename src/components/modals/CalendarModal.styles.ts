import { StyleSheet } from 'react-native';
import { normalize } from '../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  primaryLight: '#E8EDFF',
  white: '#FFFFFF',
  text: '#1A1A1A',
  subtext: '#666666',
  subtextMuted: '#666666',
  placeholder: '#6B7280',
  border: '#E5E7EB',
  danger: '#DC2626',
  weekendBlue: '#2563EB',
};

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const styles = StyleSheet.create({
  // 머릿줄과 달력 사이 구분선. 아래 버튼 위 구분선과 같은 모양이다.
  headerDivider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: COLORS.border,
  },
  // 고른 범위와 30일 경고가 들어가는 자리. 비어 있어도 높이를 지켜 달력이 밀리지 않게 한다.
  rangeSlot: {
    height: normalize(38),
    justifyContent: 'center',
    paddingHorizontal: normalize(16),
    paddingTop: normalize(8),
  },
  // 글자를 1.3배로 키운 두 줄이 들어가는 높이.
  rangeSlotLargeText: {
    height: normalize(68),
  },
  rangeLabel: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  rangeDuration: {
    fontFamily: FONTS.medium,
    color: '#4B5563',
  },
  rangeLabelNotice: {
    color: COLORS.danger,
  },

  calendarContainer: {
    width: '100%',
    paddingHorizontal: normalize(16),
  },
  monthNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: normalize(10),
  },
  monthNavButton: {
    width: normalize(32),
    height: normalize(32),
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthLabel: {
    fontSize: normalize(15),
    fontFamily: FONTS.semibold,
    fontWeight: '600',
    color: COLORS.text,
  },
  weekDaysRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: normalize(8),
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: normalize(4),
  },
  weekDayText: {
    fontSize: normalize(13),
    fontFamily: FONTS.semibold,
    fontWeight: '600',
    color: COLORS.placeholder,
  },
  daysGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    // 6주짜리 달에서 마지막 줄이 구분선에 붙지 않게 아래를 띄운다.
    paddingBottom: normalize(16),
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  rangeBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: normalize(32),
    marginTop: -normalize(16),
    backgroundColor: COLORS.primaryLight,
  },
  rangeBgStart: {
    left: '50%',
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  rangeBgEnd: {
    right: '50%',
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  // 줄이 바뀌는 쪽 모서리만 살짝 둥글려 다음 줄로 이어진다는 것을 알린다.
  rangeBgWrapLeft: {
    borderTopLeftRadius: normalize(6),
    borderBottomLeftRadius: normalize(6),
  },
  rangeBgWrapRight: {
    borderTopRightRadius: normalize(6),
    borderBottomRightRadius: normalize(6),
  },

  dayCircle: {
    width: normalize(32),
    height: normalize(32),
    borderRadius: normalize(16),
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  dayCircleSelected: {
    backgroundColor: COLORS.primary,
  },
  // 오늘은 원 대신 파란 숫자와 작은 글자로 알린다. 채운 원은 고른 날짜만 쓴다.
  todayLabel: {
    fontSize: normalize(12),
    lineHeight: normalize(14),
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  dayText: {
    fontVariant: ['tabular-nums'],
    fontSize: normalize(14),
    fontFamily: FONTS.medium,
    fontWeight: '500',
    color: COLORS.text,
  },
  dayTextSelected: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
    fontWeight: '700',
  },
  dayTextToday: {
    color: COLORS.primary,
    fontFamily: FONTS.bold,
  },

  // 지난 날짜(placeholder 색)보다도 한 단계 옅게 해 이번 달과 구분한다.
  dayTextOutside: {
    color: COLORS.placeholder,
    opacity: 0.55,
  },

  dayTextPast: {
    color: COLORS.placeholder,
  },
});
