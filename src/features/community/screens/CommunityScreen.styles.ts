import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';

export const COLORS = {
  primary: tokens.colors.primary,
  text: tokens.colors.text,
  textSecondary: tokens.colors.textSecondary,
  textTertiary: tokens.colors.textTertiary,
  border: tokens.colors.border,
  background: tokens.colors.background,
  surface: tokens.colors.surface,
  white: tokens.colors.white,
};

export const styles = StyleSheet.create({
  // 목록이 짧아도 아래가 회색으로 남지 않게 흰 바탕으로 둔다.
  // 시안(커뮤니티 A): 바탕은 회색, 뜨는 글 카드와 글 목록 면만 흰색.
  container: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },

  listHeaderContainer: {
    gap: normalize(12),
    paddingTop: normalize(12),
  },

  // 글자 단계: 글 제목·탭 16 / 순위 글 14 / 보조 12.
  // 화면 이름은 아래 내비바가 이미 보여 주므로 제목을 따로 두지 않는다.

  // 흰 면의 윗부분: 제목 없이 윗모서리 20만 둥글게 잡는 높이 8의 띠.
  sectionTop: {
    height: normalize(8),
    borderTopLeftRadius: normalize(20),
    borderTopRightRadius: normalize(20),
    backgroundColor: tokens.colors.white,
  },

  // 시안(커뮤니티 C) 고정 바: 헤더 아래 흰 바탕 한 줄. 위 4 · 옆 16 · 아래 12, 칸 사이 8.
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingTop: normalize(4),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
    backgroundColor: tokens.colors.white,
  },
  topBarSpacer: { flex: 1 },
  // 게시판 토글: 높이 40에 모서리 12 안에 높이 32에 모서리 8 칸. 고른 칸만 흰 면에 굵게. 여행기 상단바와 같은 굴곡.
  boardToggle: {
    flexDirection: 'row',
    gap: normalize(2),
    height: normalize(40),
    padding: normalize(4),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  toggleTab: {
    height: normalize(32),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTabOn: {
    backgroundColor: tokens.colors.white,
  },
  toggleText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textMuted,
  },
  toggleTextOn: {
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  searchPill: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.pageGround,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
    height: normalize(40),
    paddingLeft: normalize(14),
    paddingRight: normalize(10),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  sortPillText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  // 검색 아이콘을 누르면 토글 자리까지 늘어나는 검색칸.
  searchOpen: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    height: normalize(40),
    paddingLeft: normalize(14),
    paddingRight: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
    letterSpacing: -0.2,
  },

  sortSheetBody: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingBottom: normalize(tokens.spacing.s),
  },
  // 줄 높이 52는 터치 최소 크기(44) 위라 숫자 그대로 둔다.
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
  },
  sortRowDivider: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  sortRowText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textLabel,
  },
  sortRowTextOn: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },

  // 옆 16을 비워 목록 면이 화면 가장자리에서 떨어지게 한다. 아래는 listFootRoom이 채운다.
  postList: {
    paddingHorizontal: normalize(tokens.spacing.m),
  },
  // 글 사이 선. 선 옆 빈 자리에 바탕 회색이 비치지 않게 흰 면을 깐다.
  separatorFace: {
    backgroundColor: tokens.colors.white,
  },
  listFoot: {
    backgroundColor: tokens.colors.white,
  },
  listFootRoom: {
    height: normalize(96),
  },

  // 높이 52 · 오른쪽 16 · 아래 20. 그림자는 tokens.shadows.md 하나만 쓴다 — 안드로이드는 elevation만 읽는다.
  fab: {
    position: 'absolute',
    right: normalize(tokens.spacing.m),
    bottom: normalize(20),
    height: normalize(52),
    paddingHorizontal: normalize(22),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(tokens.spacing.s),
    ...tokens.shadows.md,
  },
  fabText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },

  listFooterLoading: {
    paddingVertical: normalize(20),
    alignItems: 'center',
  },
  listStateBox: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(20),
  },
  listEmptyFace: {
    backgroundColor: tokens.colors.white,
  },
});
