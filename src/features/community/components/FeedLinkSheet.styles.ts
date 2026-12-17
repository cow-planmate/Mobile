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
  textSecondary: '#666666',
  textMuted: '#6B7280',
  textTertiary: '#6B7280',
  textLabel: '#4B5563',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderStrong: '#D1D5DB',
  disabled: '#E5E7EB',
  danger: '#DC2626',
};

export const styles = StyleSheet.create({
  form: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(8),
  },
  intro: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
    lineHeight: normalize(19),
    marginBottom: normalize(12),
  },
  input: {
    minHeight: normalize(48),
    paddingHorizontal: normalize(12),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.text,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  error: {
    marginTop: normalize(8),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#DC2626',
  },
  removeButton: {
    alignSelf: 'flex-start',
    marginTop: normalize(12),
    paddingVertical: normalize(4),
  },
  removeText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#DC2626',
  },

  footerRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  footerButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: normalize(13),
    borderRadius: 12,
  },
  footerCancel: {
    backgroundColor: COLORS.borderLight,
  },
  footerCancelText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.textLabel,
  },
  footerApply: {
    backgroundColor: COLORS.primary,
  },
  footerApplyText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
});
