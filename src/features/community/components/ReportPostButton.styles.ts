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
  // 상단바 오른쪽 자리(48dp)에 들어가는 글자. 신고는 가끔 쓰는 동작이라 상단바에서
  // 쪽지(파랑)와 색으로 다투지 않게 회색으로 낮춘다. 누르면 신고 창이 뜬다.
  trigger: {
    width: normalize(48),
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#6B7280',
  },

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
  reasonList: {
    gap: normalize(8),
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    padding: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  reasonItemSelected: {
    backgroundColor: COLORS.primaryTint,
  },
  radio: {
    width: normalize(18),
    height: normalize(18),
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: normalize(8),
    height: normalize(8),
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
  },
  reasonTexts: {
    flex: 1,
  },
  reasonLabel: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  reasonDescription: {
    marginTop: normalize(2),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
  },

  detailsLabel: {
    marginTop: normalize(16),
    marginBottom: normalize(8),
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  detailsHint: {
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
  },
  detailsInput: {
    minHeight: normalize(84),
    padding: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.text,
    textAlignVertical: 'top',
  },
  detailsCounter: {
    marginTop: normalize(4),
    textAlign: 'right',
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
  error: {
    marginTop: normalize(12),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#DC2626',
  },

  done: {
    alignItems: 'center',
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(24),
    gap: normalize(8),
  },
  doneTitle: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  doneText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
  },

  footerRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  footerButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: normalize(52),
    borderRadius: normalize(16),
  },
  footerCancel: {
    backgroundColor: COLORS.pageGround,
  },
  footerCancelText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.textLabel,
  },
  footerSubmit: {
    backgroundColor: COLORS.primary,
  },
  footerSubmitText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  footerDisabled: {
    opacity: 0.4,
  },
});
