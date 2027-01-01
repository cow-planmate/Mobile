import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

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

export const styles = StyleSheet.create({
  form: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  intro: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textLabel,
    lineHeight: normalize(21),
    marginBottom: normalize(12),
  },
  // 테두리는 늘 두고 색만 바꿔, 누를 때 글자가 밀리지 않게 한다.
  input: {
    minHeight: normalize(52),
    paddingHorizontal: normalize(14.5),
    borderRadius: normalize(12),
    borderWidth: 1.5,
    borderColor: COLORS.pageGround,
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.text,
  },
  inputFocused: {
    borderColor: COLORS.primary,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    marginTop: normalize(6),
  },
  error: {
    flexShrink: 1,
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.danger,
  },
  removeButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: normalize(44),
    marginTop: normalize(6),
    marginBottom: normalize(-10),
  },
  removeText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.danger,
  },

  footerRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    minHeight: normalize(56),
    paddingHorizontal: normalize(24),
    borderRadius: normalize(16),
  },
  footerCancel: {
    backgroundColor: COLORS.pageGround,
  },
  footerCancelText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  footerApply: {
    flexGrow: 1,
    backgroundColor: COLORS.primary,
  },
  footerApplyDisabled: {
    backgroundColor: COLORS.disabled,
  },
  footerApplyText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  footerApplyTextDisabled: {
    color: COLORS.textLabel,
  },
});
