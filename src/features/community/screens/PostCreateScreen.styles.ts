import { StyleSheet } from 'react-native';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';

export const COLORS = tokens.colors;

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
    fontFamily: tokens.fontFamily.semibold,
    color: COLORS.text,
  },
  // 파란 면 단추. 아직 쓸 수 없을 때는 같은 파랑을 연하게 해 누를 단추임은
  // 알리되 못 누르는 상태임을 보인다. 폭은 글자에 맞춰 늘어난다.
  submitButton: {
    height: normalize(36),
    paddingHorizontal: normalize(16),
    marginRight: normalize(4),
    borderRadius: normalize(18),
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  submitButtonText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.white,
  },
  submitButtonTextDisabled: {
    color: COLORS.textSecondary,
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
    fontFamily: tokens.fontFamily.semibold,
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
    fontFamily: tokens.fontFamily.semibold,
    color: '#6B7280',
  },
  boardTabTextActive: {
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.text,
  },

  input: {
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(15),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.regular,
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
    fontFamily: tokens.fontFamily.regular,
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
    fontFamily: tokens.fontFamily.bold,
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
    fontFamily: tokens.fontFamily.regular,
    color: '#4B5563',
    lineHeight: normalize(19),
  },
  tipDot: {
    fontSize: normalize(13),
    color: '#4B5563',
    lineHeight: normalize(19),
  },
});
