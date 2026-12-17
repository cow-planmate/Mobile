import { StyleSheet } from 'react-native';
import { normalize } from '../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  text: '#1A1A1A',
  subtext: '#666666',
  placeholder: '#6B7280',
  white: '#FFFFFF',
  cell: '#F6F7F9',
  disabled: '#C3C8D0',
};

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginHorizontal: normalize(16),
    marginBottom: normalize(10),
    paddingHorizontal: normalize(12),
    height: normalize(42),
    borderRadius: 8,
    backgroundColor: COLORS.cell,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    fontSize: normalize(13.5),
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  chipScroll: {
    flexGrow: 0,
    marginBottom: normalize(8),
  },
  chipRow: {
    paddingHorizontal: normalize(16),
    gap: normalize(6),
  },
  chip: {
    paddingVertical: normalize(6),
    paddingHorizontal: normalize(12),
    borderRadius: 9999,
    backgroundColor: COLORS.cell,
  },
  chipActive: {
    backgroundColor: '#F0F4FF',
  },
  chipText: {
    fontSize: normalize(12.5),
    fontFamily: FONTS.medium,
    color: COLORS.subtext,
  },
  chipTextActive: {
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridScroll: {
    paddingHorizontal: normalize(13),
    paddingBottom: normalize(4),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  // 셀 안쪽 여백으로 간격을 만들어 4열이 정확히 맞아떨어지게 한다.
  gridCell: {
    width: '25%',
    padding: normalize(4),
  },
  // 고른 칸의 테두리가 생겨도 크기가 변하지 않도록 투명 테두리를 미리 둔다.
  cell: {
    backgroundColor: COLORS.cell,
    minHeight: normalize(42),
    paddingHorizontal: normalize(4),
    borderRadius: normalize(12),
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellSelected: {
    backgroundColor: '#F0F4FF',
    borderColor: COLORS.primary,
  },
  cellText: {
    fontSize: normalize(13.5),
    fontFamily: FONTS.medium,
    color: COLORS.subtext,
  },
  cellTextSelected: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },

  inlineLoaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: normalize(8),
  },
  loaderText: {
    fontSize: normalize(12.5),
    fontFamily: FONTS.regular,
    color: COLORS.placeholder,
  },
});
