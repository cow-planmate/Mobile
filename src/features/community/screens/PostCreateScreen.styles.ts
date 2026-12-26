import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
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
  container: {
    flex: 1,
    backgroundColor: COLORS.pageGround,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(16),
    height: normalize(56),
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topBarButton: {
    width: normalize(40),
    height: normalize(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  footer: {
    paddingTop: normalize(12),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  footerHint: {
    marginBottom: normalize(10),
    textAlign: 'center',
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  submitButton: {
    minHeight: normalize(56),
    flexDirection: 'row',
    gap: normalize(8),
    borderRadius: normalize(16),
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  submitButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  submitButtonTextDisabled: {
    color: COLORS.textLabel,
  },

  body: {
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    gap: normalize(12),
  },
  // 홈·여행기와 같은 흰 카드.
  card: {
    paddingTop: normalize(4),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
    borderRadius: normalize(20),
    backgroundColor: COLORS.white,
  },

  fieldLabel: {
    marginTop: normalize(18),
    marginBottom: normalize(8),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  fieldLabelFirst: {
    marginTop: normalize(14),
  },

  // 시안의 큰 분리형 탭: 높이 48 회색 줄 안에서 고른 칸만 흰 면으로 올라온다.
  boardTabs: {
    flexDirection: 'row',
    height: normalize(48),
    padding: normalize(4),
    gap: normalize(4),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  boardTab: {
    flex: 1,
    borderRadius: normalize(9),
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardTabActive: {
    backgroundColor: COLORS.white,
  },
  boardTabText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#6B7280',
  },
  boardTabTextActive: {
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },

  input: {
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(15),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.text,
  },
  contentInput: {
    minHeight: normalize(240),
    textAlignVertical: 'top',
    fontSize: normalize(15),
    lineHeight: normalize(23),
  },

  hint: {
    marginTop: normalize(8),
    fontSize: normalize(12),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },

  // 작성 팁 — 웹 GuidelineSection 자리. 시안은 색 상자 없이 흰 카드 안 목록이다.
  tipsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginTop: normalize(12),
    marginBottom: normalize(10),
  },
  tipsTitle: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  tipRow: {
    flexDirection: 'row',
    gap: normalize(6),
    marginBottom: normalize(6),
  },
  tipText: {
    flex: 1,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    lineHeight: normalize(19),
  },
  tipDot: {
    fontSize: normalize(13),
    color: '#4B5563',
    lineHeight: normalize(19),
  },
});
