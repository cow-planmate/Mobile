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
  // 상단바 오른쪽 자리(48dp)에 들어가는 깃발 아이콘. 누르면 신고 창이 뜬다.
  trigger: {
    width: normalize(48),
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
  },

  form: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  intro: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textLabel,
    lineHeight: normalize(21),
    marginBottom: normalize(8),
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    minHeight: normalize(44),
  },
  radio: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
  },
  radioSelected: {
    borderWidth: normalize(7),
    borderColor: COLORS.primary,
  },
  reasonLabel: {
    flex: 1,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.text,
  },
  reasonLabelSelected: {
    fontFamily: 'Pretendard-Bold',
  },

  detailsLabel: {
    marginTop: normalize(12),
    marginBottom: normalize(10),
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  detailsHint: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
  },
  // 테두리는 늘 두고 색만 바꿔, 누를 때 글자가 밀리지 않게 한다.
  detailsInput: {
    minHeight: normalize(88),
    paddingHorizontal: normalize(14.5),
    paddingVertical: normalize(12.5),
    borderRadius: normalize(12),
    borderWidth: 1.5,
    borderColor: COLORS.pageGround,
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.text,
    textAlignVertical: 'top',
  },
  detailsInputFocused: {
    borderColor: COLORS.primary,
  },

  done: {
    alignItems: 'center',
    paddingHorizontal: normalize(16),
    paddingTop: normalize(8),
    paddingBottom: normalize(24),
    gap: normalize(8),
  },
  doneTitle: {
    marginTop: normalize(6),
    fontSize: normalize(18),
    lineHeight: normalize(26),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
    textAlign: 'center',
  },
  doneText: {
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textLabel,
    textAlign: 'center',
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
  footerSubmit: {
    flexGrow: 1,
    backgroundColor: COLORS.primary,
  },
  footerSubmitDisabled: {
    backgroundColor: COLORS.disabled,
  },
  footerSubmitText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  footerSubmitTextDisabled: {
    color: COLORS.textLabel,
  },
  footerDisabled: {
    opacity: 0.4,
  },
});
