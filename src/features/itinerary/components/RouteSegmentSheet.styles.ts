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
  inlinePanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: normalize(20),
    borderTopRightRadius: normalize(20),
    backgroundColor: COLORS.white,
    shadowColor: COLORS.text,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    elevation: 6,
  },
  inlineGrabArea: {
    width: '100%',
    paddingTop: normalize(12),
    paddingBottom: normalize(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineGrabber: {
    alignSelf: 'center',
    width: normalize(40),
    height: normalize(4),
    borderRadius: normalize(2),
    backgroundColor: '#D1D5DB',
  },
  inlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: normalize(20),
    paddingRight: normalize(8),
  },
  inlineHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(8),
  },
  inlineTitle: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  inlineCount: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  inlineClose: {
    width: normalize(48),
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineScroll: { paddingTop: normalize(16) },
  inlineSegmentCaption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  // 시안: 구간마다 연한 회색 상자. 교통수단 탭은 상자 안의 흰 알약이다.
  inlineModePanel: {
    borderRadius: normalize(14),
    backgroundColor: '#F8F9FA',
    overflow: 'hidden',
  },
  modeTabs: {
    flexDirection: 'row',
    gap: normalize(2),
    padding: normalize(4),
  },
  modeTab: {
    flex: 1,
    minHeight: normalize(44),
    paddingVertical: normalize(8),
    borderRadius: normalize(10),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(5),
  },
  modeTabText: {
    flexShrink: 1,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textMuted,
  },
  modeTabTextActive: { color: COLORS.text, fontFamily: 'Pretendard-Bold' },
  modeTabActive: { backgroundColor: COLORS.white },
  modeTabUnderline: {
    position: 'absolute',
    bottom: 0,
    left: normalize(8),
    right: normalize(8),
    height: 0,
  },
  modeSummary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: normalize(6),
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(14),
    minHeight: normalize(53),
  },
  modeSummaryValue: {
    fontSize: normalize(17),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  modeSummarySecondary: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textMuted,
  },
  roadOptions: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    padding: normalize(12),
    gap: normalize(8),
  },
  roadOptionsTitle: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.textLabel,
  },
  roadOption: {
    minHeight: normalize(52),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(9),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.white,
  },
  roadOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryTint,
  },
  roadOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roadOptionTitle: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  roadOptionBadge: {
    paddingHorizontal: normalize(6),
    paddingVertical: normalize(2),
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    fontSize: normalize(10),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.white,
  },
  roadOptionMeta: {
    marginTop: normalize(3),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },
  transitEmpty: { padding: normalize(14), gap: normalize(6) },
  transitEmptyTitle: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.textLabel,
  },
  transitEmptyHint: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textMuted,
    lineHeight: normalize(17),
  },
  inlineExpandButton: {
    paddingLeft: 0,
    minHeight: normalize(48),
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  inlineRouteDetails: {
    paddingHorizontal: normalize(12),
    paddingBottom: normalize(12),
  },
  inlineRetryButton: {
    backgroundColor: COLORS.primaryTint,
    marginTop: normalize(12),
    marginHorizontal: normalize(16),
  },
  inlineRetryText: { color: COLORS.primary },
  retryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  retryText: { color: COLORS.white, fontFamily: 'Pretendard-SemiBold' },
  partialError: {
    color: COLORS.textSecondary,
    marginBottom: normalize(16),
    fontSize: normalize(13),
  },
  // 껍데기의 몸통이 줄어들 때 같이 줄어야 목록이 잘리지 않고 굴러간다.
  scrollArea: {
    flexShrink: 1,
  },
  scroll: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  summary: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textSecondary,
    marginBottom: normalize(20),
  },
  timelineRail: {
    alignItems: 'center',
    width: normalize(26),
  },
  timelineLine: {
    flex: 1,
    width: 1,
    backgroundColor: COLORS.borderStrong,
    marginVertical: normalize(5),
  },
  segmentBody: {
    flex: 1,
    minWidth: 0,
    paddingBottom: normalize(22),
  },
  segmentCaption: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textSecondary,
    marginBottom: normalize(8),
  },
  modePanel: {
    backgroundColor: COLORS.surface,
    borderRadius: normalize(12),
    padding: normalize(12),
  },
  destination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },

  stateBox: {
    paddingVertical: normalize(40),
    alignItems: 'center',
    gap: normalize(8),
  },
  stateText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textTertiary,
    textAlign: 'center',
  },

  segment: {
    flexDirection: 'row',
    gap: normalize(12),
  },
  segmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(26),
    marginBottom: normalize(8),
    gap: normalize(5),
  },
  segmentPlaceName: {
    flexShrink: 1,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  numberBadge: {
    minWidth: normalize(26),
    height: normalize(26),
    paddingHorizontal: normalize(4),
    borderRadius: normalize(13),
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },

  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingVertical: normalize(8),
  },
  modeLabel: {
    width: normalize(52),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },
  modeValue: {
    flex: 1,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textLabel,
  },
  modeValueMuted: {
    color: COLORS.textTertiary,
  },

  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    paddingLeft: normalize(28),
    minHeight: normalize(44),
  },
  expandButtonText: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.primary,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(6),
    marginTop: normalize(8),
    marginBottom: normalize(4),
  },
  chip: {
    minHeight: normalize(44),
    justifyContent: 'center',
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(5),
    borderRadius: 9999,
    backgroundColor: COLORS.borderLight,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
  },
  chipText: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },

  routeCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: normalize(12),
    marginTop: normalize(8),
  },
  routeCardTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  routeTotalTime: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  routePayment: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.textLabel,
  },
  routeSubtitle: {
    marginTop: normalize(2),
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },

  bar: {
    flexDirection: 'row',
    height: normalize(18),
    borderRadius: 9999,
    overflow: 'hidden',
    marginTop: normalize(8),
    marginBottom: normalize(8),
  },
  barSegment: {
    minWidth: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  barSegmentText: {
    fontSize: normalize(9),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.white,
  },
  barSegmentTextWalk: {
    color: COLORS.textSecondary,
  },

  stepRow: {
    marginTop: normalize(4),
  },
  stepLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: normalize(4),
  },
  stepTag: {
    paddingHorizontal: normalize(6),
    paddingVertical: normalize(1),
    borderRadius: 4,
  },
  stepTagText: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.white,
  },
  stepBusTag: {
    backgroundColor: '#ECFDF3',
  },
  stepBusTagText: {
    color: '#15803D',
  },
  stepLaneBadge: {
    paddingHorizontal: normalize(5),
    paddingVertical: normalize(1),
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 4,
  },
  stepLaneBadgeText: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.textLabel,
  },
  stepText: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },
  stepTextMuted: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },

  passStopsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
    paddingVertical: normalize(3),
  },
  passStopsButtonText: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },
  passStopsList: {
    paddingLeft: normalize(10),
    paddingTop: normalize(2),
    gap: normalize(2),
  },
  passStopItem: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },

  mapToggle: {
    minHeight: normalize(44),
    justifyContent: 'center',
    marginTop: normalize(10),
    paddingVertical: normalize(7),
    borderRadius: 8,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
  },
  mapToggleActive: {
    backgroundColor: COLORS.primary,
  },
  mapToggleText: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.textSecondary,
  },
  mapToggleTextActive: {
    color: COLORS.white,
  },
  mapUnavailable: {
    marginTop: normalize(6),
    color: COLORS.textMuted,
    fontSize: normalize(12),
  },

  lastEndStation: {
    marginTop: normalize(6),
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textTertiary,
  },
});
