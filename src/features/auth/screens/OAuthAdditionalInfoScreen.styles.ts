import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 로그인·회원가입과 같은 구성: 회색 바탕 위에 흰 카드, 회색 입력칸, 파란 큰 버튼.
export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AUTH_A.ground },
  flex1: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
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

  footer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(12),
    backgroundColor: AUTH_A.ground,
  },
});
