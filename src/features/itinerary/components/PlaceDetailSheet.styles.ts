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

export const styles = StyleSheet.create({
  scroll: {
    flexShrink: 1,
  },
  body: {
    paddingBottom: normalize(16),
  },

  // 사진은 손가락으로 넘긴다. 화살표를 얹으면 사진을 가린다.
  photoStrip: {
    backgroundColor: COLORS.surface,
  },
  photo: {
    height: normalize(200),
  },
  photoEmpty: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    backgroundColor: COLORS.surface,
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
    paddingBottom: normalize(6),
    gap: normalize(6),
    alignItems: 'flex-start',
  },
  chip: {
    height: normalize(22),
    justifyContent: 'center',
    paddingHorizontal: normalize(7),
    borderRadius: normalize(6),
    backgroundColor: COLORS.pageGround,
  },
  chipText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(12),
    color: '#4B5563',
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
    marginHorizontal: normalize(16),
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
    color: COLORS.primary,
  },

  // 대표 메뉴만 따로 세운다. 나머지는 알약으로 늘어놓는다.
  menuCard: {
    flexDirection: 'row',
    gap: normalize(10),
    padding: normalize(11),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFFBEB',
    backgroundColor: '#FFFBEB',
  },
  menuLabel: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(10.5),
    color: '#B45309',
  },
  menuName: {
    marginTop: normalize(2),
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(13),
    color: COLORS.text,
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
    width: normalize(74),
    fontFamily: 'Pretendard-Regular',
    fontSize: normalize(14),
    color: '#6B7280',
  },
  infoValue: {
    flex: 1,
    fontFamily: 'Pretendard-SemiBold',
    fontSize: normalize(15),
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
    marginHorizontal: normalize(16),
    marginTop: normalize(12),
    height: normalize(52),
    borderRadius: normalize(12),
    backgroundColor: COLORS.primary,
  },
  homepageText: {
    fontFamily: 'Pretendard-Bold',
    fontSize: normalize(17),
    color: COLORS.white,
  },

  state: {
    minHeight: normalize(220),
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(10),
    paddingHorizontal: normalize(28),
  },
  stateText: {
    fontFamily: 'Pretendard-Medium',
    fontSize: normalize(13),
    lineHeight: normalize(20),
    textAlign: 'center',
    color: COLORS.textSecondary,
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
    paddingHorizontal: normalize(16),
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
