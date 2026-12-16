import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(회원가입)의 값에 홈·여행기와 같은 회색 바탕 + 흰 카드 구성을 얹었다.
export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AUTH_A.ground },
  flex1: { flex: 1 },

  // 뒤로 가기와 제목 자리는 로그인과 같다. 단계 막대는 뒤로 가기와 같은 줄에 둔다.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(8),
    marginBottom: sf(8),
    paddingLeft: sf(10),
    paddingRight: sf(16),
  },
  headerBackButton: {
    width: sf(44),
    height: sf(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCount: {
    minWidth: sf(36),
    textAlign: 'right',
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.textStrong,
    fontVariant: ['tabular-nums'],
  },

  scrollContainer: {
    paddingHorizontal: sf(16),
    paddingBottom: sf(24),
  },
  title: {
    fontSize: sp(24),
    fontFamily: FONTS.bold,
    lineHeight: sp(31),
    letterSpacing: -0.6,
    color: AUTH_A.text,
  },
  description: {
    marginTop: sf(8),
    fontSize: sp(15),
    fontFamily: FONTS.regular,
    lineHeight: sp(22.5),
    color: AUTH_A.textMuted,
    letterSpacing: -0.2,
  },

  // 홈·여행기와 같은 흰 카드.
  card: {
    marginTop: sf(20),
    padding: sf(AUTH_A.cardPadding),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
    gap: sf(18),
  },

  authInputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(8),
  },
  authInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontSize: sp(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.text,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  authInputPlaceholder: { color: AUTH_A.textMuted },
  authValue: {
    flex: 1,
    minWidth: 0,
    fontSize: sp(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
    includeFontPadding: false,
  },

  eyeButton: {
    width: sf(44),
    height: sf(44),
    alignItems: 'center',
    justifyContent: 'center',
  },

  inlineButton: {
    height: sf(44),
    paddingHorizontal: sf(14),
    borderRadius: sf(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineButtonText: {
    fontSize: sp(14),
    fontFamily: FONTS.bold,
    letterSpacing: -0.2,
  },

  timerText: {
    paddingHorizontal: sf(10),
    fontSize: sp(15),
    fontFamily: FONTS.semibold,
    color: AUTH_A.error,
    fontVariant: ['tabular-nums'],
  },
  verifiedMark: { paddingHorizontal: sf(10) },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
    marginTop: sf(4),
  },
  resendHint: {
    fontSize: sp(13),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
  },
  resendButton: {
    minHeight: sf(44),
    paddingHorizontal: sf(4),
    justifyContent: 'center',
  },
  resendButtonText: {
    fontSize: sp(13),
    fontFamily: FONTS.semibold,
    color: AUTH_A.primary,
    fontVariant: ['tabular-nums'],
  },
  resendButtonTextDisabled: { color: AUTH_A.textMuted },

  statusText: {
    marginTop: sf(8),
    marginHorizontal: sf(2),
    fontSize: sp(13),
    lineHeight: sp(18),
    fontFamily: FONTS.semibold,
  },
  statusTextOk: { color: AUTH_A.primary },
  statusTextError: { color: AUTH_A.error },
  statusTextMuted: { color: AUTH_A.textMuted },
  checkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
    marginTop: sf(8),
    marginHorizontal: sf(2),
  },
  checkingText: { fontSize: sp(13), fontFamily: FONTS.semibold },

  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: sf(6),
    marginTop: sf(8),
    paddingHorizontal: sf(2),
  },
  errorIcon: { marginTop: sf(2) },
  errorText: {
    flex: 1,
    color: AUTH_A.error,
    fontSize: sp(13),
    fontFamily: FONTS.medium,
    lineHeight: sp(18),
  },

  requirementsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: sf(14),
    rowGap: sf(6),
    marginTop: sf(10),
    marginHorizontal: sf(2),
  },

  groupLabel: {
    marginBottom: sf(8),
    marginLeft: sf(2),
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.textStrong,
    letterSpacing: -0.2,
  },
  genderContainer: {
    flexDirection: 'row',
    gap: sf(8),
  },
  genderButton: {
    flex: 1,
    height: sf(52),
    borderRadius: sf(12),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  genderButtonError: { borderColor: AUTH_A.error },
  genderButtonText: {
    fontSize: sp(16),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
  },
  genderButtonTextSelected: {
    fontFamily: FONTS.bold,
    color: AUTH_A.white,
  },

  agreementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(6),
    paddingVertical: sf(4),
    paddingLeft: sf(14),
    paddingRight: sf(8),
    borderRadius: sf(12),
    backgroundColor: AUTH_A.fill,
  },
  checkboxHit: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(10),
    minHeight: sf(48),
  },
  checkbox: {
    width: sf(22),
    height: sf(22),
    borderRadius: sf(6),
    borderWidth: 2,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.white,
  },
  checkboxActive: {
    backgroundColor: AUTH_A.primary,
    borderColor: AUTH_A.primary,
  },
  agreementText: {
    flex: 1,
    fontSize: sp(15),
    fontFamily: FONTS.medium,
    color: AUTH_A.text,
  },
  requiredText: {
    color: AUTH_A.primary,
    fontFamily: FONTS.bold,
  },
  agreementViewButton: {
    minHeight: sf(48),
    paddingLeft: sf(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(2),
    justifyContent: 'center',
  },
  agreementViewText: {
    fontSize: sp(14),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
  },

  footer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(12),
    backgroundColor: AUTH_A.ground,
  },
});
