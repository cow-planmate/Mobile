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
    fontSize: sp(28),
    fontFamily: FONTS.bold,
    lineHeight: sp(36),
    letterSpacing: -0.6,
    marginBottom: sf(20),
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

  // 비밀번호 찾기는 카드 밖 가운데에 둔다. 카드 안에는 입력과 로그인만 남긴다.
  fieldAssistRow: {
    alignItems: 'center',
  },
  forgotButton: {
    minHeight: sf(44),
    paddingHorizontal: sf(8),
    justifyContent: 'center',
  },
  forgotText: {
    fontSize: sp(14),
    fontFamily: FONTS.medium,
    color: AUTH_A.textMuted,
    letterSpacing: -0.2,
  },

  submitButtonWrapper: {
    width: '100%',
    position: 'relative',
    marginTop: sf(AUTH_A.cardGap),
  },

  // 카드 없이 선으로만 나눈다. 아래 회원가입 줄은 화면 맨 아래에 붙는다.
  bottomArea: {
    flex: 1,
  },
  socialContainer: {
    marginTop: sf(AUTH_A.cardGap + 8),
  },
  socialTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(12),
    marginBottom: sf(12),
  },
  socialLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D1D5DB',
  },
  socialTitle: {
    fontSize: sp(13),
    fontFamily: FONTS.medium,
    color: AUTH_A.textMuted,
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
    height: sf(56),
    borderRadius: sf(16),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.white,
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
    marginTop: 'auto',
    paddingTop: sf(24),
  },
  signupHint: {
    fontSize: sp(14),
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
    fontSize: sp(14),
    fontFamily: FONTS.bold,
    color: AUTH_A.text,
    letterSpacing: -0.2,
  },
});
