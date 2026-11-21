import { StyleSheet } from 'react-native';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { CREATE_BUTTON_COLLAPSED } from '../../itinerary/utils/createButtonCollapse';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  body: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  createButton: {
    position: 'absolute',
    right: normalize(20),
    bottom: normalize(20),
    height: normalize(CREATE_BUTTON_COLLAPSED),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...tokens.shadows.md,
  },
  createButtonText: {
    color: tokens.colors.white,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
  },
  // 검색칸 + 필터 아이콘. 테두리 상자 없이 회색 면 하나와 아이콘만 둔다.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.xs),
    paddingLeft: normalize(tokens.spacing.m),
    paddingRight: normalize(tokens.spacing.xs),
    paddingVertical: normalize(tokens.spacing.xs),
    backgroundColor: tokens.colors.white,
  },
  // 터치 영역 48은 좁은 화면 보정(0.95배)을 받지 않게 숫자 그대로 둔다.
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 걸어 둔 조건 수. 경고가 아니라 상태라서 파랑 대신 검정이다.
  filterBadge: {
    position: 'absolute',
    top: 7,
    right: 6,
    minWidth: 16,
    height: 16,
    paddingHorizontal: normalize(tokens.spacing.xs),
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.text,
  },
  filterBadgeText: {
    fontSize: tokens.fontSize.xxs,
    lineHeight: 12,
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
    fontVariant: ['tabular-nums'],
  },

  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingBottom: normalize(tokens.spacing.xs),
    backgroundColor: tokens.colors.white,
  },
  resultScroll: {
    flex: 1,
  },
  resultScrollContent: {
    alignItems: 'center',
    gap: normalize(6),
    paddingLeft: normalize(tokens.spacing.m),
  },
  resultCount: {
    marginRight: normalize(tokens.spacing.xs),
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: normalize(32),
    paddingLeft: normalize(12),
    paddingRight: normalize(tokens.spacing.s),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.pageGround,
  },
  appliedChipText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.text,
  },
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
  // 조작부와 목록을 가르는 회색 띠. 선은 긋지 않는다.
  band: {
    height: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },

  bottomSheetBody: {
    flexShrink: 1,
  },
  bottomSheetBodyContent: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(tokens.spacing.s),
  },
  filterSection: {
    marginBottom: normalize(28),
  },
  filterSectionLabel: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    marginBottom: normalize(12),
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(tokens.spacing.s),
  },
  option: {
    height: normalize(36),
    justifyContent: 'center',
    paddingHorizontal: normalize(14),
    borderRadius: tokens.radius.round,
    backgroundColor: tokens.colors.pageGround,
  },
  optionSelected: {
    backgroundColor: tokens.colors.text,
  },
  // 회색 면 위 글자라 textLabel(6.8:1)을 쓴다.
  optionText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  optionTextSelected: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.white,
  },
  resetLink: {
    minHeight: 48,
    justifyContent: 'center',
  },
  resetLinkText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  applyButton: {
    height: 56,
    borderRadius: tokens.radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: tokens.colors.primary,
  },
  applyButtonText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.white,
  },

  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingHorizontal: normalize(tokens.spacing.m),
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
  sortBand: {
    height: normalize(tokens.spacing.s),
    marginTop: normalize(tokens.spacing.s),
    backgroundColor: tokens.colors.pageGround,
  },
  sortOrderSection: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(20),
    paddingBottom: normalize(tokens.spacing.s),
  },
});
