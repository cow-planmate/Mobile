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
  // 시안(여행기 C): 오른쪽·아래 16, 높이 48, 그림자는 떠 있는 단추라 진하게(0.16).
  createButton: {
    position: 'absolute',
    right: normalize(16),
    bottom: normalize(16),
    height: normalize(CREATE_BUTTON_COLLAPSED),
    borderRadius: normalize(24),
    backgroundColor: tokens.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: tokens.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  createButtonText: {
    color: tokens.colors.white,
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
  },

  // 시안(여행기 B): 검색칸과 '필터' 단추. 흰 바탕 한 줄, 둘 다 높이 40에 모서리 12의 회색 면이다.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingTop: normalize(4),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
    backgroundColor: tokens.colors.white,
  },
  searchField: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    height: normalize(40),
    paddingHorizontal: normalize(12),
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
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    height: normalize(40),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  filterButtonText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  // 걸어 둔 조건 수. 경고가 아니라 상태라서 파랑 대신 검정이다.
  filterBadge: {
    minWidth: normalize(18),
    height: normalize(18),
    paddingHorizontal: normalize(5),
    borderRadius: normalize(9),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.text,
  },
  filterBadgeText: {
    fontSize: normalize(11),
    lineHeight: normalize(13),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
    fontVariant: ['tabular-nums'],
  },

  // 걸어 둔 조건 칩 줄. 검색 줄 아래 회색 바탕 위에 놓이고, 칩 아래 12는 목록이 가진다.
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
    paddingTop: normalize(12),
  },
  chipRow: {
    gap: normalize(6),
    paddingHorizontal: normalize(16),
  },
  appliedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    height: normalize(32),
    paddingLeft: normalize(12),
    paddingRight: normalize(10),
    borderRadius: normalize(16),
    borderWidth: 1,
    borderColor: tokens.colors.borderStrong,
    backgroundColor: tokens.colors.white,
  },
  appliedChipText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },

  filterBody: {
    flexShrink: 1,
  },
  filterBodyContent: {
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingTop: normalize(tokens.spacing.s),
  },
  filterSection: {
    marginBottom: normalize(28),
  },
  filterSectionLabel: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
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

});
