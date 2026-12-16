import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';

export const COLORS = tokens.colors;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.pageGround,
  },
  // 글이 짧아도 마지막 덩어리가 바닥까지 내려와 회색 꼬리를 남기지 않는다.
  scrollBody: {
    flexGrow: 1,
  },
  // 홈·여행기와 같은 흰 카드. 좌우 16 띄우고 모서리 20.
  block: {
    marginHorizontal: normalize(16),
    borderRadius: normalize(20),
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  blockFill: {
    flexGrow: 1,
  },
  // 카드 사이 간격. 선 없이 회색 바탕이 그대로 보인다.
  band: {
    height: normalize(12),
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
    fontFamily: tokens.fontFamily.semibold,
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
    fontFamily: tokens.fontFamily.medium,
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  stateLink: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.primary,
  },

  header: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(14),
  },
  headerDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: normalize(16),
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginBottom: normalize(8),
  },
  statusTag: {
    paddingHorizontal: normalize(8),
    paddingVertical: normalize(3),
    borderRadius: tokens.radius.s,
  },
  statusTagText: {
    fontSize: normalize(10),
    fontFamily: tokens.fontFamily.bold,
  },
  statusTagAnswered: {
    backgroundColor: tokens.tones.success.bg,
  },
  statusTagPending: {
    backgroundColor: tokens.tones.warning.bg,
  },
  statusTagTextAnswered: {
    color: tokens.tones.success.fg,
  },
  statusTagTextPending: {
    color: tokens.tones.warning.fg,
  },
  title: {
    fontSize: normalize(19),
    lineHeight: normalize(27),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.text,
    marginBottom: normalize(10),
  },
  metaRow: {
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
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.semibold,
    color: COLORS.textLabel,
  },
  metaText: {
    fontSize: normalize(11),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.textTertiary,
  },
  metaViews: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
  },

  authorActions: {
    flexDirection: 'row',
    gap: normalize(6),
    marginTop: normalize(12),
  },
  authorActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(6),
    borderRadius: tokens.radius.m,
    backgroundColor: COLORS.borderLight,
  },
  authorActionText: {
    fontSize: normalize(11),
    fontFamily: tokens.fontFamily.semibold,
    color: COLORS.textSecondary,
  },
  authorActionDanger: {
    backgroundColor: tokens.tones.danger.bg,
  },
  authorActionDangerText: {
    color: tokens.tones.danger.fg,
  },
  authorActionAccent: {
    backgroundColor: tokens.tones.success.bg,
  },
  authorActionAccentText: {
    color: tokens.tones.success.fg,
  },

  body: {
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(18),
  },

  reactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(12),
    paddingBottom: normalize(20),
  },
  reactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(7),
    minWidth: normalize(112),
    height: normalize(44),
    paddingHorizontal: normalize(16),
    borderRadius: tokens.radius.round,
    backgroundColor: COLORS.pageGround,
  },
  reactionButtonActive: {
    backgroundColor: tokens.tones.primary.bg,
  },
  reactionButtonActiveDislike: {
    backgroundColor: COLORS.border,
  },
  reactionText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.textSecondary,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  reactionTextActive: {
    color: tokens.tones.primary.fg,
  },
  reactionTextActiveDislike: {
    color: COLORS.text,
  },

  otherHeading: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(10),
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.bold,
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  // 마지막 줄의 밑선이 이 줄의 윗선을 대신한다 — 겹쳐 긋지 않는다.
  otherMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    paddingVertical: normalize(15),
  },
  otherMoreText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.semibold,
    color: COLORS.textSecondary,
  },
});
