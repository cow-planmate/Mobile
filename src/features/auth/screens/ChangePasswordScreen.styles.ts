import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(비밀번호 변경)의 값을 그대로 옮겼다.
export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AUTH_A.ground },
  flex1: { flex: 1 },

  scrollContainer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(16),
    paddingBottom: sf(24),
  },
  description: {
    fontSize: sp(15),
    fontFamily: FONTS.regular,
    lineHeight: sp(22.5),
    color: AUTH_A.textMuted,
    letterSpacing: -0.2,
  },

  // 홈·여행기와 같은 흰 카드. 확인용인 현재 비밀번호는 새 비밀번호와 카드를 따로 쓴다.
  form: {
    marginTop: sf(16),
    gap: sf(AUTH_A.cardGap),
  },
  card: {
    padding: sf(AUTH_A.cardPadding),
    borderRadius: sf(AUTH_A.cardRadius),
    backgroundColor: AUTH_A.white,
    gap: sf(18),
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

  footer: {
    paddingHorizontal: sf(16),
    paddingTop: sf(12),
    paddingBottom: sf(24),
    backgroundColor: AUTH_A.ground,
  },
});
