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
    height: normalize(34),
    paddingHorizontal: normalize(14),
    marginRight: normalize(8),
    borderRadius: tokens.radius.round,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.4,
  },
  submitButtonText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.white,
  },

  body: {
    padding: normalize(16),
    gap: normalize(12),
  },
  // 홈·여행기와 같은 흰 카드.
  card: {
    padding: normalize(16),
    borderRadius: normalize(20),
    backgroundColor: COLORS.white,
  },

  fieldLabel: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: '#4B5563',
    marginBottom: normalize(8),
    marginLeft: normalize(2),
  },

  boardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(7),
  },
  boardChip: {
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(9),
    borderRadius: tokens.radius.round,
    backgroundColor: COLORS.pageGround,
  },
  boardChipActive: {
    backgroundColor: COLORS.primary,
  },
  boardChipText: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.medium,
    color: COLORS.textSecondary,
  },
  boardChipTextActive: {
    color: COLORS.white,
  },

  input: {
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(16),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.text,
  },
  contentInput: {
    minHeight: normalize(220),
    textAlignVertical: 'top',
    lineHeight: normalize(24),
  },

  hint: {
    marginTop: normalize(6),
    fontSize: normalize(11),
    lineHeight: normalize(16),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.textTertiary,
  },

  // 작성 팁 — 웹 GuidelineSection 자리
  tipsBox: {
    backgroundColor: tokens.colors.primaryTint,
    borderRadius: normalize(20),
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(13),
  },
  tipsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginBottom: normalize(7),
  },
  tipsTitle: {
    fontSize: normalize(12.5),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.primary,
  },
  tipRow: {
    flexDirection: 'row',
    gap: normalize(6),
  },
  tipText: {
    flex: 1,
    fontSize: normalize(12.5),
    fontFamily: tokens.fontFamily.regular,
    color: '#3F5BB5',
    lineHeight: normalize(20),
  },
  tipDot: {
    fontSize: normalize(12.5),
    color: '#3F5BB5',
    lineHeight: normalize(20),
  },
});
