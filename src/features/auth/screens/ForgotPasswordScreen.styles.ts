import { StyleSheet } from 'react-native';
import { AUTH_A, FONTS } from '../authTokens';
import { sf, sp } from '../../../utils/normalize';

// 시안 A안(비밀번호 찾기)의 값을 그대로 옮겼다.
export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AUTH_A.white },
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

  form: {
    marginTop: sf(28),
    gap: sf(24),
  },






  resultContainer: {
    marginTop: sf(20),
  },
  resultIconWrap: {
    width: sf(56),
    height: sf(56),
    borderRadius: sf(16),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: AUTH_A.tint,
  },
  // 공용 큰 로딩 표시(40)를 다른 그림(28)과 같은 크기로 줄인다.
  resultSpinner: { transform: [{ scale: 0.7 }] },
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
    backgroundColor: AUTH_A.white,
  },
});
