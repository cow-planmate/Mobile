import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(비밀번호 찾기)의 값을 그대로 옮겼다.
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
  // 홈·여행기와 같은 흰 카드.
  card: {
    padding: sf(AUTH_A.cardPadding),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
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

  form: {
    marginTop: sf(20),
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
  authInputLocked: { color: AUTH_A.textMuted },
  authValue: {
    flex: 1,
    minWidth: 0,
    fontSize: sp(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
    includeFontPadding: false,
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
  verifiedMark: {
    paddingHorizontal: sf(10),
  },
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

  statusTextOk: {
    marginTop: sf(8),
    marginHorizontal: sf(2),
    fontSize: sp(13),
    lineHeight: sp(18),
    fontFamily: FONTS.semibold,
    color: AUTH_A.primary,
  },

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

  resultContainer: {
    marginTop: sf(20),
    padding: sf(20),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
  },
  resultIconWrap: {
    width: sf(56),
    height: sf(56),
    borderRadius: sf(16),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.tint,
  },
  resultIconWrapError: { backgroundColor: '#FEF2F2' },
  resultTitle: {
    marginTop: sf(18),
    fontSize: sp(22),
    fontFamily: FONTS.bold,
    letterSpacing: -0.5,
    color: AUTH_A.text,
  },
  resultBody: {
    marginTop: sf(10),
    fontSize: sp(15),
    fontFamily: FONTS.regular,
    lineHeight: sp(24),
    color: AUTH_A.textStrong,
    letterSpacing: -0.2,
  },
  resultBodyStrong: {
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
  },
  resultNote: {
    marginTop: sf(16),
    paddingVertical: sf(12),
    paddingHorizontal: sf(14),
    borderRadius: sf(12),
    backgroundColor: AUTH_A.fill,
  },
  resultNoteText: {
    fontSize: sp(14),
    lineHeight: sp(21),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
  },

  footer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(12),
    backgroundColor: AUTH_A.ground,
  },
});
