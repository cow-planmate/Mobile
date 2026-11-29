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

  // 글자 단계: 섹션 머릿줄 18 / 글 제목·탭 16 / 순위 글 14 / 보조 12.
  // 화면 이름은 아래 내비바가 이미 보여 주므로 제목을 따로 두지 않는다.

  // 섹션 머릿줄. 높이 52는 숫자 그대로, 아래 진한 선으로 내용과 가른다.
  sectionHead: {
    height: 52,
    paddingHorizontal: normalize(tokens.spacing.m),
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.borderStrong,
  },
  // 오른쪽 정렬 단추가 자체 여백을 가지므로 바깥 여백을 줄인다.
  sectionHeadWithAction: {
    paddingRight: normalize(tokens.spacing.xs),
  },
  // 섹션과 섹션 사이를 가르는 회색 띠.
  band: {
    height: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },

  // 전체 글 머릿줄 아래 검색칸.
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(12),
    paddingBottom: normalize(tokens.spacing.xs),
  },
  // 터치 영역 44는 좁은 화면 보정을 받지 않게 숫자 그대로 둔다.
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 44,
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
});
