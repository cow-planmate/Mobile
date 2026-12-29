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
  topBarActions: {
    flexDirection: 'row',
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.pageGround,
  },
  // 글이 짧아도 마지막 덩어리가 바닥까지 내려와 회색 꼬리를 남기지 않는다.
  scrollBody: {
    flexGrow: 1,
    paddingBottom: normalize(24),
  },
  // 홈·여행기와 같은 흰 카드. 좌우 16 띄우고 모서리 20.
  block: {
    marginHorizontal: normalize(12),
    borderRadius: normalize(20),
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  // 받은 내용이 짧아도 아래까지 흰 바탕이 이어지게 남은 자리를 채운다.
  loadedBody: {
    flexGrow: 1,
  },
  blockFill: {
    flexGrow: 1,
  },
  // 회색이 보이는 유일한 자리. 덩어리 사이를 벌려 글이 위에 붙지 않게 한다.
  band: {
    height: normalize(10),
  },
  bandUnderTopBar: {},

  topBar: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: normalize(10),
    paddingHorizontal: normalize(16),
    height: normalize(56),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topBarButton: {
    width: normalize(32),
    height: normalize(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },

  header: {
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(20),
    backgroundColor: COLORS.white,
  },
  title: {
    fontSize: normalize(24),
    lineHeight: normalize(32),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
    letterSpacing: -0.6,
  },
  metaRow: {
    marginTop: normalize(14),
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: normalize(8),
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    height: normalize(28),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(14),
  },
  chipRegion: { backgroundColor: '#F0F4FF' },
  chipDuration: { backgroundColor: COLORS.pageGround },
  chipRegionText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.primary,
  },
  chipDurationText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  tagLine: {
    marginTop: normalize(6),
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.primary,
  },

  authorActions: {
    flexDirection: 'row',
    gap: normalize(6),
    marginTop: normalize(14),
  },
  authorActionButton: {
    flex: 1,
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  authorActionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  authorActionDanger: {},
  authorActionDangerText: {
    color: '#DC2626',
  },
  authorActionBusy: {
    opacity: 0.5,
  },

  authorTouchable: {
    minHeight: normalize(36),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  metaAuthor: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  metaText: {
    marginTop: normalize(12),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },

  actionCard: {
    paddingTop: normalize(16),
    paddingHorizontal: normalize(18),
    paddingBottom: normalize(18),
    gap: normalize(10),
  },
  // 바로 아래가 탭 메뉴라 안전 여백은 메뉴가 맡는다.
  footer: {
    paddingVertical: normalize(12),
    paddingHorizontal: normalize(16),
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  forkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    minHeight: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: COLORS.primary,
  },
  forkButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  forkButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  forkButtonTextOff: {
    color: '#4B5563',
  },

  section: {
    paddingHorizontal: normalize(18),
    paddingTop: normalize(6),
    paddingBottom: normalize(18),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: normalize(56),
  },
  sectionTitleGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(8),
  },
  sectionSubtitle: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  dayTabs: {
    flexDirection: 'row',
    gap: normalize(6),
    marginBottom: normalize(12),
  },
  // 웹과 같은 라운드 8 사각형. 알약이 아니라 각진 칸이라 아래 목록과 결이 맞는다.
  dayTab: {
    height: normalize(36),
    justifyContent: 'center',
    paddingHorizontal: normalize(14),
    borderRadius: normalize(18),
    backgroundColor: COLORS.pageGround,
  },
  dayTabActive: {
    backgroundColor: COLORS.text,
  },
  dayTabText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  dayTabTextActive: {
    color: COLORS.white,
  },

  body: {
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(20),
  },

  reactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  reactionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    height: normalize(48),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    gap: normalize(6),
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
  },
  shareButtonCompact: {
    flex: 0,
    width: normalize(48),
  },
  reactionButtonActive: {
    backgroundColor: '#F0F4FF',
  },
  reactionButtonActiveDislike: {
    backgroundColor: '#E5E7EB',
  },
  reactionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#666666',
    fontVariant: ['tabular-nums'],
  },
  similarHeading: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  similarSubtitle: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(3),
    paddingBottom: normalize(10),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },
  similarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(10),
  },
  similarThumb: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: normalize(8),
  },
  similarThumbEmpty: {
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  similarBody: {
    flex: 1,
    minWidth: 0,
  },
  similarTitle: {
    fontSize: normalize(13.5),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  similarMeta: {
    marginTop: normalize(2),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },
  similarCounts: {
    marginTop: normalize(3),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },

  reactionTextActive: {
    color: COLORS.primary,
  },
  reactionTextActiveDislike: {
    color: COLORS.text,
  },
});
