import { StyleSheet } from 'react-native';
import { normalize } from '../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  text: '#1A1A1A',
  subtext: '#4B5563',
  placeholder: '#646B78',
  white: '#FFFFFF',
  cell: '#F1F3F5',
  line: '#E5E7EB',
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
    paddingLeft: normalize(12),
    paddingRight: normalize(4),
    height: normalize(44),
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: COLORS.cell,
  },
  // 입력 중에는 파란 테두리로 지금 글자를 치는 칸임을 알린다.
  searchBoxActive: {
    borderColor: COLORS.primary,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    // 돋보기와 위아래 여백을 눌러도 입력되도록 칸을 왼쪽 끝과 위아래로 넓힌다.
    alignSelf: 'stretch',
    marginLeft: -normalize(36),
    paddingLeft: normalize(36),
    fontSize: normalize(14),
    fontFamily: FONTS.medium,
    color: COLORS.text,
  },
  clearButton: {
    width: normalize(36),
    height: normalize(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: COLORS.line,
  },
  sectionLabel: {
    paddingHorizontal: normalize(16),
    marginBottom: normalize(10),
    fontSize: normalize(15),
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  sectionLabelCount: {
    fontFamily: FONTS.medium,
    color: COLORS.placeholder,
  },
  scrollContent: {
    paddingTop: normalize(16),
    paddingBottom: normalize(12),
  },
  sectionGap: {
    height: normalize(20),
  },

  // 셀 안쪽 여백으로 간격을 만들어 4열이 정확히 맞아떨어지게 한다.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: normalize(12),
  },
  gridCell: {
    width: '25%',
    padding: normalize(4),
  },
  gridCellWide: {
    width: '50%',
    padding: normalize(4),
  },
  // 글자를 키우면 한 줄에 세 칸씩 둔다.
  gridCellLargeText: { width: '33.33%' },
  gridCellWideLargeText: { width: '66.66%' },
  cell: {
    minHeight: normalize(44),
    paddingHorizontal: normalize(4),
    borderRadius: normalize(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    backgroundColor: COLORS.cell,
  },
  cellSelected: {
    backgroundColor: COLORS.text,
  },
  cellText: {
    fontSize: normalize(14),
    fontFamily: FONTS.medium,
    color: COLORS.subtext,
  },
  cellTextSelected: {
    fontFamily: FONTS.bold,
    color: COLORS.white,
  },

  resultRow: {
    minHeight: normalize(56),
    marginHorizontal: normalize(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  resultRowLast: {
    borderBottomWidth: 0,
  },
  resultName: {
    fontSize: normalize(15),
    fontFamily: FONTS.semibold,
    color: COLORS.text,
  },
  resultNameSelected: {
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  resultParent: {
    marginLeft: normalize(6),
    fontSize: normalize(13),
    fontFamily: FONTS.regular,
    color: COLORS.placeholder,
  },

  centerBox: {
    flex: 1,
    paddingHorizontal: normalize(24),
  },
  boneSearch: {
    marginHorizontal: normalize(16),
  },
  boneLabel: {
    marginTop: normalize(19),
    marginBottom: normalize(9),
    marginLeft: normalize(16),
  },
});
