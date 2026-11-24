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
  container: {
    flex: 1,
    backgroundColor: tokens.colors.white,
  },

  listHeaderContainer: {
    backgroundColor: tokens.colors.white,
  },

  // 지금 뜨는 글. 순위 세 줄을 흰 면 위에 바로 늘어놓는다.
  // 줄 높이 44는 터치 최소 크기라 그대로 두고, 위아래 여백만 줄여 목록에 자리를 넘긴다.
  hotSection: {
    paddingTop: normalize(tokens.spacing.s),
    paddingBottom: 0,
  },
  hotHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(tokens.spacing.s),
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingBottom: normalize(tokens.spacing.xs),
  },
  hotHeadTitle: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    letterSpacing: -0.3,
  },
  hotHeadSub: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
  },
  hotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    minHeight: 44,
    paddingHorizontal: normalize(tokens.spacing.m),
  },
  hotRowPressed: {
    backgroundColor: tokens.colors.surface,
  },
  // 순위는 파랑 대신 검정 굵은 숫자. 파랑은 글쓰기 단추에만 쓴다.
  hotRank: {
    width: normalize(tokens.spacing.m),
    textAlign: 'center',
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  hotTitle: {
    flex: 1,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.text,
  },
  hotMeta: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  // 지금 뜨는 글과 그 아래 검색·목록을 가르는 회색 띠. 선은 긋지 않는다.
  band: {
    height: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },

  // 검색칸과 정렬 단추 한 줄.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.xs),
    paddingLeft: normalize(tokens.spacing.m),
    paddingRight: normalize(tokens.spacing.xs),
    paddingTop: normalize(tokens.spacing.s),
    paddingBottom: normalize(tokens.spacing.xs),
  },
  // 터치 영역 48은 좁은 화면 보정을 받지 않게 숫자 그대로 둔다.
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 48,
    paddingHorizontal: normalize(12),
  },
  sortButtonText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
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

  postList: {
    paddingBottom: normalize(96),
  },

  // 여행기 createButton과 같은 값(높이 48 · 오른쪽 20 · 아래 20).
  // 그림자는 tokens.shadows.md 하나만 쓴다 — 안드로이드는 elevation만 읽는다.
  fab: {
    position: 'absolute',
    right: normalize(20),
    bottom: normalize(20),
    height: normalize(48),
    paddingHorizontal: normalize(20),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(7),
    ...tokens.shadows.md,
  },
  fabText: {
    fontSize: normalize(tokens.fontSize.s),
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
});
