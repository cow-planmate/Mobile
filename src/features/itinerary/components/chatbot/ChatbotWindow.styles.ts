import { StyleSheet } from 'react-native';
import { normalize } from '../../../../utils/normalize';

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

/**
 * 창이 자리를 두는 법.
 *
 * 높이를 정해 두는 대신 위아래 여백만 두고 그 사이를 채운다. 창이 떠 있는
 * 동안에는 뒤를 만질 수 없으니 좁게 띄울 이유가 없다 - 위로는 날씨 카드를
 * 덮고, 아래로는 접힌 장소 시트 바로 위까지 내려간다.
 */
export const WINDOW_TOP = normalize(8);
export const WINDOW_BOTTOM = normalize(10);

export const styles = StyleSheet.create({
  // 창은 화면을 덮지 않는다. 바깥은 비어 있어 시간표가 그대로 눌린다.
  // 진입 단추와 같은 상자 안에 놓아 둘의 자리가 같이 움직인다.
  window: {
    position: 'absolute',
    left: normalize(12),
    right: normalize(12),
    zIndex: 41,
    borderRadius: normalize(24),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  // 머릿줄 — 웹과 같이 아바타·부제를 두고, 닫기는 진입 단추가 맡는다.
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(10),
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
  },
  avatar: {
    width: normalize(38),
    height: normalize(38),
    borderRadius: normalize(13),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
  },
  avatarDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: normalize(11),
    height: normalize(11),
    borderRadius: normalize(6),
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headTitle: {
    fontSize: normalize(13.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  headSubtitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    marginTop: normalize(2),
  },
  headSubtitleText: {
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  headActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(2),
  },
  headClose: {
    width: normalize(30),
    height: normalize(30),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },

  scroll: { flex: 1, backgroundColor: '#F8F9FA' },
  body: {
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(14),
    gap: normalize(10),
  },

  // 말풍선 — 내가 한 말은 오른쪽 파랑, AI가 한 말은 왼쪽 흰 카드.
  row: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(10),
    borderRadius: normalize(16),
  },
  bubbleMine: {
    backgroundColor: '#1344FF',
    borderBottomRightRadius: normalize(5),
  },
  bubbleBot: {
    backgroundColor: '#F1F3F5',
    borderBottomLeftRadius: normalize(5),
  },
  /** 카드 다음에 이어지는 글. 카드에 붙어 버리지 않게 한 칸 띄운다. */
  bubbleTextAfterCard: { marginTop: normalize(8) },
  bubbleText: {
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  bubbleTextMine: {
    color: '#FFFFFF',
    fontFamily: 'Pretendard-Medium',
  },
  /** 서버가 **로 강조한 자리. 색은 둘러싼 글에서 물려받는다. */
  bubbleStrong: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  bubbleStrongMine: {
    fontFamily: 'Pretendard-Bold',
  },
  // 웹은 모든 말풍선에 "방금"을 붙이지만, 지난 대화에도 방금이라 적히면
  // 거짓이 된다. 자리는 웹과 같게 두고 값만 실제 시각으로 찍는다.
  stamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    marginTop: normalize(4),
  },
  stampText: {
    fontSize: normalize(9.5),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  stampTextMine: { color: '#C7D2FE' },

  // 첫 화면에서 권하는 세 마디. 무엇을 물어도 되는지 예를 보여 준다.
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(8),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(11),
    borderRadius: 12,
    backgroundColor: '#F1F3F5',
  },
  promptText: {
    flex: 1,
    fontSize: normalize(12.5),
    fontFamily: 'Pretendard-SemiBold',
    color: '#666666',
  },

  pending: {
    alignSelf: 'flex-start',
    maxWidth: '84%',
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(11),
    borderRadius: normalize(16),
    borderBottomLeftRadius: normalize(5),
    backgroundColor: '#F1F3F5',
  },
  pendingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  pendingText: {
    fontSize: normalize(12.5),
    fontFamily: 'Pretendard-SemiBold',
    color: '#666666',
  },
  pendingSub: {
    marginTop: normalize(3),
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(8),
    padding: normalize(11),
    borderRadius: 12,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: normalize(12),
    lineHeight: normalize(17),
    fontFamily: 'Pretendard-Medium',
  },

  /**
   * 읊어 준 장소 한 줄.
   *
   * 옆으로 미는 띠가 아니라 말 아래에 쌓는다. 띠는 한 번에 둘밖에 안 보여
   * 몇 곳을 권했는지 세어지지 않고, 이어지는 설명과도 따로 놀았다.
   */
  placeCard: {
    marginVertical: normalize(5),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    padding: normalize(10),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  placeThumb: {
    width: normalize(54),
    height: normalize(54),
    borderRadius: 8,
  },
  placeThumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
  },
  placeBody: { flex: 1, gap: normalize(2) },
  placeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  placeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  placeAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
    marginTop: normalize(1),
  },
  placeAddressIcon: {
    flexShrink: 0,
  },
  placeAddressText: {
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Regular',
    color: '#666666',
    flex: 1,
  },
  placeAction: {
    width: normalize(30),
    height: normalize(30),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  placeCategory: {
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  placeTitle: {
    flex: 1,
    fontSize: normalize(12.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },

  // 아직 반영하지 않은 제안
  preview: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8EDFF',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  previewHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: normalize(10),
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(11),
    backgroundColor: '#F0F4FF',
  },
  previewEyebrow: {
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  previewTitle: {
    marginTop: normalize(3),
    fontSize: normalize(13.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  /** 반영하거나 취소한 제안. 기록으로만 남으므로 한 걸음 물러나 보이게 둔다. */
  previewDone: {
    opacity: 0.75,
  },
  previewHeadBody: {
    flex: 1,
  },
  previewBadge: {
    paddingHorizontal: normalize(9),
    paddingVertical: normalize(4),
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EDFF',
  },
  previewBadgeText: {
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
  },
  /** 반영한 것만 색을 준다 - 되돌릴 수 없는 일이라 눈에 띄어야 한다. */
  previewBadgeApplied: {
    backgroundColor: '#F0FDF4',
    borderColor: '#F0FDF4',
  },
  previewBadgeAppliedText: {
    color: '#15803D',
  },
  previewBody: {
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(11),
    gap: normalize(9),
  },
  previewCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
  },
  previewBlocks: {
    gap: normalize(5),
    paddingTop: normalize(9),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  previewBlockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(44),
    paddingLeft: normalize(10),
    paddingRight: normalize(6),
    paddingVertical: normalize(6),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    backgroundColor: '#F8F9FA',
  },
  previewBlockTime: {
    width: normalize(78),
    fontSize: normalize(11),
    fontFamily: 'Pretendard-Bold',
    color: '#6B7280',
  },
  previewBlockName: {
    flex: 1,
    fontSize: normalize(11.5),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  previewBlockInfo: {
    width: normalize(32),
    height: normalize(32),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  previewBlockMap: {
    width: normalize(32),
    height: normalize(32),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  previewDay: {
    gap: normalize(5),
  },
  /** 며칠차인지. 이틀 이상일 때만 붙어 같은 시각이 두 번 나오는 것을 가른다. */
  previewDayLabel: {
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  previewHint: {
    paddingHorizontal: normalize(11),
    paddingVertical: normalize(8),
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    fontSize: normalize(10.5),
    lineHeight: normalize(16),
    fontFamily: 'Pretendard-Medium',
    color: '#666666',
  },
  previewFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    padding: normalize(11),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  previewDiscard: {
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(11),
    borderRadius: 12,
  },
  previewDiscardText: {
    fontSize: normalize(12.5),
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
  },
  previewApply: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    paddingVertical: normalize(11),
    borderRadius: 12,
    backgroundColor: '#1344FF',
  },
  previewApplyText: {
    fontSize: normalize(12.5),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  previewBusy: { opacity: 0.6 },

  // 일정을 저장하기 전에는 쓸 수 없다
  empty: {
    margin: normalize(14),
    alignItems: 'center',
    gap: normalize(8),
    paddingHorizontal: normalize(24),
    paddingVertical: normalize(32),
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  emptyIcon: {
    width: normalize(46),
    height: normalize(46),
    borderRadius: normalize(14),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
  },
  emptyTitle: {
    marginTop: normalize(4),
    fontSize: normalize(13.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  emptyBody: {
    fontSize: normalize(12),
    lineHeight: normalize(18),
    textAlign: 'center',
    fontFamily: 'Pretendard-Regular',
    color: '#666666',
  },

  // 밑줄 입력칸
  foot: {
    padding: normalize(12),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  carry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    marginBottom: normalize(8),
    paddingHorizontal: normalize(4),
  },
  carryText: {
    fontSize: normalize(10.5),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: normalize(8),
  },
  input: {
    flex: 1,
    minHeight: normalize(40),
    maxHeight: normalize(110),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(10),
    borderRadius: 12,
    backgroundColor: '#F1F3F5',
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    textAlignVertical: 'top',
  },
  send: {
    width: normalize(40),
    height: normalize(40),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#1344FF',
  },
  sendOff: { backgroundColor: '#E5E7EB' },
  disclaimer: {
    marginTop: normalize(8),
    textAlign: 'center',
    fontSize: normalize(10),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
});
