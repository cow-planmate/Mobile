import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  primaryPressed: '#0D34CC',
  primaryTint: '#F0F4FF',
  primarySurface: '#EFF6FF',
  sub: '#E8EDFF',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  pageGround: '#F1F3F5',
  white: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  textMuted: '#6B7280',
  textTertiary: '#6B7280',
  textLabel: '#4B5563',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderStrong: '#D1D5DB',
  disabled: '#E5E7EB',
  danger: '#DC2626',
};

/** 스크롤하면 창 위쪽에 고정되는 이름 줄의 높이. 닫기 단추(위 여백 8 + 44)를 품는다. */
export const NAME_BAR_HEIGHT = normalize(60);

export const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  body: {
    paddingBottom: normalize(8),
  },
  // 내용이 창 모서리에 닿지 않게 위아래를 흰 면과 구분선으로 끊는다.
  edgeLine: {
    height: 1,
    marginHorizontal: normalize(20),
    backgroundColor: COLORS.border,
  },
  bottomEdge: {
    height: normalize(20),
    backgroundColor: COLORS.white,
  },
  mapButton: {
    height: normalize(56),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    borderRadius: normalize(16),
    backgroundColor: COLORS.primary,
  },
  mapButtonText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(16),
    color: COLORS.white,
  },
  nameBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: NAME_BAR_HEIGHT,
    justifyContent: 'center',
    paddingLeft: normalize(20),
    paddingRight: normalize(60),
    backgroundColor: COLORS.white,
  },
  nameBarText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(18),
    letterSpacing: -0.4,
    color: COLORS.text,
  },
  nameBarLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },

  // 사진은 손가락으로 넘긴다. 화살표를 얹으면 사진을 가린다.
  photoStrip: {
    backgroundColor: COLORS.surface,
  },
  photo: {
    height: normalize(200),
  },
  photoEmpty: {
    height: normalize(136),
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    backgroundColor: COLORS.pageGround,
  },
  photoEmptyText: {
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(12),
    color: COLORS.textTertiary,
  },
  photoCount: {
    position: 'absolute',
    right: normalize(10),
    bottom: normalize(10),
    height: normalize(24),
    justifyContent: 'center',
    paddingHorizontal: normalize(9),
    borderRadius: normalize(12),
    backgroundColor: 'rgba(26, 26, 26, 0.6)',
  },
  photoCountText: {
    fontFamily: 'Pretendard-SemiBold',
    fontSize: normalize(12),
    color: COLORS.white,
  },
  photoCopyright: {
    position: 'absolute',
    left: normalize(10),
    bottom: normalize(10),
    height: normalize(24),
    justifyContent: 'center',
    paddingHorizontal: normalize(8),
    borderRadius: normalize(12),
    backgroundColor: 'rgba(26, 26, 26, 0.6)',
  },
  photoCopyrightText: {
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(11),
    color: COLORS.white,
  },

  head: {
    paddingHorizontal: normalize(20),
    paddingTop: normalize(16),
    paddingBottom: normalize(4),
    gap: normalize(6),
    alignItems: 'flex-start',
  },
  chip: {
    height: normalize(22),
    justifyContent: 'center',
    paddingHorizontal: normalize(8),
    borderRadius: normalize(6),
  },
  chipText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(12),
  },
  name: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(22),
    lineHeight: normalize(28),
    letterSpacing: -0.5,
    color: COLORS.text,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(4),
  },
  address: {
    flex: 1,
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(14),
    lineHeight: normalize(20),
    color: '#6B7280',
  },

  // 시안: 구역마다 연한 회색 상자 하나.
  section: {
    marginHorizontal: normalize(20),
    marginTop: normalize(10),
    padding: normalize(14),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
    gap: normalize(8),
  },
  sectionTitle: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(15),
    color: COLORS.text,
  },
  overview: {
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(15),
    lineHeight: normalize(24),
    color: COLORS.text,
  },
  moreText: {
    fontFamily: 'Pretendard-SemiBold',
    fontSize: normalize(14),
    paddingVertical: normalize(6),
    color: COLORS.textLabel,
  },

  // 대표 메뉴는 이름을 굵게, 나머지는 알약으로 늘어놓는다.
  firstMenu: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(6),
  },
  menuName: {
    flexShrink: 1,
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(15),
    color: COLORS.text,
  },
  menuLabel: {
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(13),
    color: COLORS.textTertiary,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(6),
  },
  pill: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(6),
    borderRadius: 9999,
    backgroundColor: COLORS.white,
  },
  pillText: {
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(12),
    color: COLORS.textLabel,
  },

  // 이용 정보는 한 줄씩. 두 칸으로 놓으면 좁은 폭에서 글자가 접힌다.
  infoRow: {
    flexDirection: 'row',
    gap: normalize(12),
    paddingVertical: normalize(2),
  },
  infoBody: {
    flex: 1,
    flexDirection: 'row',
    gap: normalize(12),
  },
  infoLabel: {
    width: normalize(62),
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(14),
    lineHeight: normalize(22),
    color: '#6B7280',
  },
  infoValue: {
    flex: 1,
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(14),
    lineHeight: normalize(22),
    color: COLORS.text,
  },

  noticeRow: {
    gap: normalize(3),
    paddingVertical: normalize(7),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  noticeName: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(11.5),
    color: COLORS.textTertiary,
  },
  noticeText: {
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(12.5),
    lineHeight: normalize(19),
    color: COLORS.textLabel,
  },
  roomCard: {
    padding: normalize(12),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: normalize(3),
  },
  roomTitle: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(13),
    color: COLORS.text,
  },
  roomMeta: {
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(12),
    color: COLORS.textTertiary,
  },
  homepage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    marginHorizontal: normalize(20),
    marginTop: normalize(12),
    height: normalize(48),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  homepageText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(15),
    color: COLORS.text,
  },

  state: {
    flex: 1,
    borderWidth: 0,
  },
  boneHead: {
    gap: normalize(10),
    paddingHorizontal: normalize(20),
    paddingVertical: normalize(16),
  },
  boneSections: {
    gap: normalize(10),
    paddingHorizontal: normalize(20),
  },

  foot: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  footButton: {
    flex: 1,
    minHeight: normalize(46),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footButtonText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(13),
    color: COLORS.textSecondary,
  },
  footPrimary: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  footPrimaryText: {
    color: COLORS.white,
  },
  sourceNotice: {
    paddingHorizontal: normalize(20),
    paddingTop: normalize(14),
    paddingBottom: normalize(6),
  },
  sourceNoticeText: {
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(12),
    lineHeight: normalize(17),
    color: '#6B7280',
  },
});
