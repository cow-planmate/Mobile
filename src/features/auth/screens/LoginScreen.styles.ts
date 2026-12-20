import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(로그인)의 값을 그대로 옮겼다.
export const styles = StyleSheet.create({
  // 흰 바탕에 카드 없이 입력칸만 둔다(시안 A안).
  container: {
    flex: 1,
    backgroundColor: AUTH_A.white,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: sf(20),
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

  logo: {
    marginTop: sf(8),
    marginBottom: sf(28),
    marginLeft: sf(4),
  },
  form: {
    gap: sf(24),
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
  // 비밀번호 찾기는 입력칸 아래 오른쪽에 둔다.
  fieldAssistRow: {
    alignItems: 'flex-end',
    marginTop: -sf(12),
  },
  forgotButton: {
    minHeight: sf(44),
    justifyContent: 'center',
  },
  forgotText: {
    fontSize: sp(14),
    fontFamily: FONTS.medium,
    color: AUTH_A.textMuted,
    letterSpacing: -0.2,
  },

  // 로그인 · 또는 · Google · 회원가입은 화면 맨 아래로 모은다.
  bottomArea: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: sf(12),
    paddingTop: sf(24),
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sf(12),
    marginVertical: sf(4),
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: AUTH_A.line,
  },
  orText: {
    fontSize: sp(13),
    fontFamily: FONTS.medium,
    color: AUTH_A.textMuted,
  },
  socialButton: {
    width: '100%',
    height: sf(56),
    borderRadius: sf(16),
    borderWidth: 1.5,
    borderColor: AUTH_A.line,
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

  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: sf(2),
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
