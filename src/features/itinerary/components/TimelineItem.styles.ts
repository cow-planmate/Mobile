import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  card: '#FFFFFF',
  text: '#1A1A1A',
  placeholder: '#646B78',
  border: '#E5E7EB',
  error: '#CF2020',
  surface: '#F3F4F6',
};

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const CATEGORY_COLORS = {
  0: {
    border: '#84cc16',
    bg: '#f7fee7',
    borderTint: '#d9f99d',
    badgeBg: '#ecfccb',
    badgeText: '#3f6212',
    textMain: '#14532d',
    textSub: '#4d7c0f',
  },
  1: {
    border: '#f97316',
    bg: '#fff7ed',
    borderTint: '#fed7aa',
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    textMain: '#7c2d12',
    textSub: '#c2410c',
  },
  2: {
    border: '#3b82f6',
    bg: '#eff6ff',
    borderTint: '#bfdbfe',
    badgeBg: '#dbeafe',
    badgeText: '#1e40af',
    textMain: '#1e3a8a',
    textSub: '#1d4ed8',
  },
  3: {
    border: '#8b5cf6',
    bg: '#f5f3ff',
    borderTint: '#ddd6fe',
    badgeBg: '#ede9fe',
    badgeText: '#5b21b6',
    textMain: '#4c1d95',
    textSub: '#6d28d9',
  },
  4: {
    border: '#646B78',
    bg: '#F8F9FA',
    borderTint: '#E5E7EB',
    badgeBg: '#f1f5f9',
    badgeText: '#475569',
    textMain: '#1A1A1A',
    textSub: '#646B78',
  },
};

export const styles = StyleSheet.create({
  // 위아래 2px씩 비워 붙어 있는 두 블록 사이에 틈을 만든다. 블록 높이는 머무는 시간 그대로다.
  cardContainer: {
    flexDirection: 'row',
    width: '100%',
    paddingLeft: 0,
    paddingVertical: normalize(2),
    alignItems: 'stretch',
  },
  // 흰 면 하나로 끝낸다. 시간표 바탕(연회색) 위에서 경계가 보이도록 흰색이고, 테두리·그림자는 쓰지 않는다.
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: normalize(12),
    // 얇은 테두리로 회색 바탕과 붙은 블록을 갈라 보인다. 안쪽 위치는 그대로다.
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingLeft: normalize(11),
    paddingRight: normalize(3),
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  // 다른 장소를 놓는 동안. 누를 수 없다는 것을 색과 사라진 손잡이·메뉴로 알린다.
  cardMuted: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D9DDE3',
  },
  textMuted: {
    color: '#4B5563',
  },
  // 15분 칸처럼 낮은 블록은 한 줄로 가운데에 놓는다.
  cardCompact: {
    alignItems: 'center',
    paddingVertical: normalize(2),
  },
  // 시간을 늘리는 중. 테두리가 굵어진 만큼(1px) 안쪽을 줄여 글자가 밀리지 않게 한다.
  cardResizing: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    paddingLeft: normalize(10),
    paddingRight: normalize(2),
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  cardResizingCompact: {
    paddingVertical: 1,
  },
  head: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    minWidth: 0,
    // 위 손잡이(위에서 5~9)와 이름표가 붙지 않도록 띄운다.
    paddingTop: normalize(12),
    // 글자 옆과 아래 빈 곳을 눌러도 수정 창이 열리도록 블록을 다 채운다.
    // 오른쪽은 ⋯ 버튼 자리까지 넓힌다. 버튼이 위에 있어 먼저 눌린다.
    alignSelf: 'stretch',
    marginLeft: -normalize(11),
    paddingLeft: normalize(11),
    marginRight: -normalize(39),
    paddingRight: normalize(39),
  },
  headResizing: {
    paddingTop: normalize(11),
  },
  headCompact: {
    paddingTop: 0,
    // 한 줄 글자를 가운데에 둔다.
    alignSelf: 'auto',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  badge: {
    height: normalize(20),
    paddingHorizontal: normalize(6),
    borderRadius: normalize(6),
    justifyContent: 'center',
  },
  // 15분 블록은 이름 뒤에 같은 이름표를 한 줄로 둔다. 바탕·글자색은 갈래별로 TimelineItem에서 준다.
  badgeCompact: {
    marginLeft: normalize(8),
    flexShrink: 0,
  },
  badgeText: {
    fontSize: normalize(12),
    fontFamily: FONTS.bold,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: normalize(2),
    minWidth: 0,
  },
  nameText: {
    marginTop: normalize(2),
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: FONTS.bold,
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
  nameTextCompact: {
    flexShrink: 1,
    fontSize: normalize(13),
    fontFamily: FONTS.semibold,
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  metaText: {
    fontSize: normalize(12),
    fontFamily: FONTS.semibold,
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  // 15분 블록을 늘리고 줄이는 동안 이름표 자리에 두는 시간.
  metaTextCompact: {
    marginLeft: normalize(8),
    flexShrink: 0,
  },
  metaTextResizing: {
    color: COLORS.primary,
    fontFamily: FONTS.bold,
  },
  memoText: {
    fontSize: normalize(12),
    fontFamily: FONTS.regular,
    lineHeight: normalize(17),
    marginTop: normalize(2),
    color: '#646B78',
  },
  // 이름표·시간 줄(위에서 12 + 높이 20의 가운데 22)과 "···"(높이 26)의 가운데를 맞춘다.
  actionContainer: {
    marginLeft: normalize(4),
    marginTop: normalize(9),
  },
  actionResizing: {
    marginTop: normalize(8),
  },
  actionCompact: {
    marginTop: 0,
  },
  moreButton: {
    width: normalize(32),
    height: normalize(26),
    justifyContent: 'center',
    alignItems: 'center',
  },
});
