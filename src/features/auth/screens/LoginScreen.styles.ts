import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(로그인)의 값을 그대로 옮겼다.
export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AUTH_A.ground,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: sf(AUTH_A.cardGap + 4),
  },

  // 메인 위에 올라오는 화면이라 되돌아갈 길을 맨 위에 둔다.
  backButton: {
    width: sf(44),
    height: sf(44),
    marginLeft: -sf(10),
    marginBottom: sf(8),
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: sp(24),
    fontFamily: FONTS.bold,
    lineHeight: sp(31),
    letterSpacing: -0.6,
    marginBottom: sf(24),
    color: AUTH_A.text,
  },

  // 홈·여행기와 같은 흰 카드.
  card: {
    padding: sf(AUTH_A.cardPadding),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
  },
  form: {
    gap: sf(14),
  },

  inputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontSize: sp(16),
    fontFamily: FONTS.regular,
    color: AUTH_A.text,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },

  eyeButton: {
    width: sf(44),
    height: sf(44),
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: sf(6),
    marginTop: sf(8),
    paddingHorizontal: sf(2),
  },
  errorIcon: {
    marginTop: sf(2),
  },
  errorText: {
    flex: 1,
    color: AUTH_A.error,
    fontSize: sp(13),
    fontFamily: FONTS.medium,
    lineHeight: sp(18),
  },

  fieldAssistRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  forgotButton: {
    minHeight: sf(44),
    paddingHorizontal: sf(2),
    justifyContent: 'center',
  },
  forgotText: {
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.textStrong,
    letterSpacing: -0.2,
  },

  submitButtonWrapper: {
    width: '100%',
    position: 'relative',
    marginTop: sf(AUTH_A.cardGap),
  },

  socialContainer: {
    marginTop: sf(AUTH_A.cardGap),
    padding: sf(AUTH_A.cardPadding),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
  },
  socialTitle: {
    marginBottom: sf(12),
    fontSize: sp(14),
    fontFamily: FONTS.semibold,
    color: AUTH_A.textStrong,
    letterSpacing: -0.2,
  },
  socialButtons: {
    width: '100%',
    gap: sf(10),
  },
  socialButtonWrapper: {
    width: '100%',
    position: 'relative',
  },
  socialButton: {
    width: '100%',
    height: sf(52),
    borderRadius: sf(12),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.fill,
    gap: sf(10),
  },
  socialButtonText: {
    fontSize: sp(16),
    fontFamily: FONTS.semibold,
    color: AUTH_A.text,
    letterSpacing: -0.2,
  },

  lastUsedTooltip: {
    position: 'absolute',
    top: -sf(12),
    right: sf(12),
    zIndex: 10,
    height: sf(24),
    paddingHorizontal: sf(9),
    borderRadius: sf(12),
    justifyContent: 'center',
    backgroundColor: AUTH_A.primary,
  },
  lastUsedTooltipText: {
    fontSize: sp(12),
    fontFamily: FONTS.bold,
    color: AUTH_A.white,
    letterSpacing: -0.2,
  },

  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: sf(2),
    marginTop: sf(12),
  },
  signupHint: {
    fontSize: sp(15),
    fontFamily: FONTS.regular,
    color: AUTH_A.textMuted,
    letterSpacing: -0.2,
  },
  signupButton: {
    minHeight: sf(44),
    paddingHorizontal: sf(6),
    justifyContent: 'center',
  },
  signupButtonText: {
    fontSize: sp(15),
    fontFamily: FONTS.bold,
    color: AUTH_A.primary,
    letterSpacing: -0.2,
  },
});
