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
  blockFill: {
    flexGrow: 1,
  },
  // 카드 사이 간격. 선 없이 회색 바탕이 그대로 보인다.
  band: {
    height: normalize(10),
  },
  bandUnderTopBar: {},

  topBar: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  topBarActions: {
    flexDirection: 'row',
    gap: normalize(4),
  },

  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(10),
    padding: normalize(24),
  },
  stateText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  stateLink: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.primary,
  },

  header: {
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(20),
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginBottom: normalize(10),
  },
  statusTag: {
    height: normalize(22),
    paddingHorizontal: normalize(8),
    borderRadius: normalize(6),
    justifyContent: 'center',
  },
  statusTagText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  statusTagAnswered: {
    backgroundColor: '#F0FDF4',
  },
  statusTagPending: {
    backgroundColor: '#F3F4F6',
  },
  statusTagTextAnswered: {
    color: '#15803D',
  },
  statusTagTextPending: {
    color: '#6B7280',
  },
  title: {
    fontSize: normalize(22),
    lineHeight: normalize(30),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  metaRow: {
    marginTop: normalize(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },

  authorTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  metaAuthor: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: COLORS.text,
  },
  metaText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  metaViews: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },

  authorActions: {
    flexDirection: 'row',
    gap: normalize(6),
    marginTop: normalize(14),
  },
  authorActionButton: {
    width: normalize(64),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: normalize(5),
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
  authorActionAccent: {
    flex: 1,
    width: undefined,
    minWidth: 0,
    backgroundColor: '#F0F4FF',
  },
  authorActionAccentText: {
    fontFamily: 'Pretendard-Bold',
    color: COLORS.primary,
  },

  body: {
    paddingHorizontal: normalize(18),
    paddingTop: normalize(20),
  },

  reactionRow: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(20),
    paddingHorizontal: normalize(18),
    paddingBottom: normalize(18),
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
  reactionButtonActive: {
    backgroundColor: '#F0F4FF',
  },
  reactionButtonActiveDislike: {
    backgroundColor: '#E5E7EB',
  },
  reactionText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#666666',
    fontVariant: ['tabular-nums'],
  },
  reactionTextActive: {
    color: COLORS.primary,
  },
  reactionTextActiveDislike: {
    color: COLORS.text,
  },

  otherHeading: {
    paddingHorizontal: normalize(18),
    paddingTop: normalize(20),
    paddingBottom: normalize(4),
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.text,
  },
  // 마지막 줄의 밑선이 이 줄의 윗선을 대신한다 — 겹쳐 긋지 않는다.
  otherMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    minHeight: normalize(52),
  },
  otherMoreText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
});
