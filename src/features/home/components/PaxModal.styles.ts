import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
  text: '#1A1A1A',
  placeholder: '#646B78',
  border: '#E5E7EB',
  surface: '#F3F4F6',
};

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const styles = StyleSheet.create({
  counterSection: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(4),
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingVertical: normalize(14),
  },
  counterLabelContainer: {
    flexDirection: 'column',
  },
  counterLabel: {
    fontSize: normalize(15),
    fontFamily: FONTS.semibold,
    fontWeight: '600',
    color: COLORS.text,
  },
  counterSubLabel: {
    fontSize: normalize(12),
    fontFamily: FONTS.regular,
    fontWeight: '400',
    color: COLORS.placeholder,
    marginTop: normalize(2),
  },
  counterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
  },
  counterValue: {
    fontSize: normalize(18),
    minWidth: normalize(20),
    textAlign: 'center',
    fontFamily: FONTS.bold,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    width: '100%',
  },
});
