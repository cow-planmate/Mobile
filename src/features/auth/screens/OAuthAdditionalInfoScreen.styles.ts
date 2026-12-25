import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 로그인·회원가입과 같은 구성: 회색 바탕 위에 흰 카드, 회색 입력칸, 파란 큰 버튼.
export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AUTH_A.white },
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
    paddingHorizontal: sf(20),
    paddingBottom: sf(24),
  },
  title: {
    fontSize: sp(28),
    fontFamily: FONTS.bold,
    lineHeight: sp(36),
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
    marginTop: sf(28),
    gap: sf(24),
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

  footer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(12),
    backgroundColor: AUTH_A.white,
  },
});
