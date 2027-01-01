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
  textSecondary: '#646B78',
  textMuted: '#646B78',
  textTertiary: '#646B78',
  textLabel: '#4B5563',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderStrong: '#D1D5DB',
  disabled: '#E5E7EB',
  danger: '#CF2020',
  success: '#15803D',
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
    // 바깥 여백과 그림자는 다른 창(PopupModal)과 같다.
    left: normalize(20),
    right: normalize(20),
    zIndex: 41,
    borderRadius: normalize(20),
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },

  // 머릿줄에는 닫기만 둔다.
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: normalize(6),
    paddingRight: normalize(8),
    paddingBottom: normalize(4),
    paddingLeft: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  headTitle: {
    flex: 1,
    fontSize: normalize(17),
    letterSpacing: -0.3,
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  headClose: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },

  scroll: { flex: 1 },
  body: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(14),
    gap: normalize(10),
  },

  // 말풍선 — 내가 한 말은 오른쪽 파랑, AI가 한 말은 왼쪽 회색.
  row: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: normalize(14),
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
  /** 추천 카드가 든 말풍선. 글이 짧아도 카드가 좁아지지 않게 폭을 정해 둔다. */
  bubbleWide: { width: '92%', maxWidth: '92%' },
  /** 카드 다음에 이어지는 글. 카드에 붙어 버리지 않게 한 칸 띄운다. */
  bubbleTextAfterCard: { marginTop: normalize(8) },
  bubbleText: {
    fontSize: normalize(14),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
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
  // 첫 화면에서 권하는 세 마디. 무엇을 물어도 되는지 예를 보여 준다.
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(8),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(8),
    minHeight: normalize(44),
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  promptText: {
    flex: 1,
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },

  pending: {
    alignSelf: 'flex-start',
    maxWidth: '84%',
    paddingHorizontal: normalize(14),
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
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  pendingSub: {
    marginTop: normalize(3),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },

  /** 말풍선 아래에 서는 단추. 다시 시도, 그만두기. */
  outline: {
    alignSelf: 'flex-start',
    minHeight: normalize(44),
    paddingHorizontal: normalize(16),
    justifyContent: 'center',
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  outlineText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },

  /**
   * 읊어 준 장소 한 줄.
   *
   * 옆으로 미는 띠가 아니라 말 아래에 쌓는다. 띠는 한 번에 둘밖에 안 보여
   * 몇 곳을 권했는지 세어지지 않고, 이어지는 설명과도 따로 놀았다.
   */
  placeCard: {
    marginVertical: normalize(8),
    padding: normalize(10),
    borderRadius: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
  },
  placeThumb: {
    width: normalize(48),
    height: normalize(48),
    borderRadius: normalize(10),
  },
  placeThumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  placeBody: { flex: 1, gap: normalize(2) },
  placeAddressText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  placeAdd: {
    minHeight: normalize(44),
    marginTop: normalize(8),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(10),
    backgroundColor: '#F1F3F5',
  },
  placeAddText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  /** 장소 상세를 여는 ⓘ. 추천 카드와 제안에서 같은 모양으로 둔다. */
  info: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeCategory: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#1E40AF',
  },
  placeTitle: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },

  // 제안 카드. 반영하기 전과 반영한 뒤가 같은 틀을 쓴다.
  plan: {
    padding: normalize(14),
    borderRadius: normalize(16),
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  planTitle: {
    flexShrink: 1,
    fontSize: normalize(16),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  planFoot: {
    flexDirection: 'row',
    gap: normalize(8),
    marginTop: normalize(12),
  },
  discard: {
    minHeight: normalize(48),
    paddingHorizontal: normalize(14),
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  discardText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  discardOff: { color: '#9CA3AF' },
  apply: {
    flex: 1,
    minHeight: normalize(48),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    borderRadius: normalize(12),
    backgroundColor: '#1344FF',
  },
  applyBusy: { backgroundColor: '#E5E7EB' },
  applyText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  applyBusyText: { color: '#4B5563' },
  appliedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  appliedText: {
    marginTop: normalize(4),
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  showTimetable: {
    minHeight: normalize(48),
    marginTop: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  alert: {
    marginTop: normalize(10),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(10),
    borderRadius: normalize(10),
  },
  alertError: { backgroundColor: '#FEF2F2' },
  alertWarning: { backgroundColor: '#FFFBEB' },
  alertText: {
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Medium',
  },
  alertErrorText: { color: '#CF2020' },
  alertWarningText: { color: '#B45309' },

  // 바뀌는 장소 목록
  changeDay: {
    marginTop: normalize(4),
  },
  changeDayLabel: {
    marginTop: normalize(6),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  changeDayDate: {
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  changeNote: {
    marginTop: normalize(4),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  changeDivided: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  change: {
    minHeight: normalize(60),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingVertical: normalize(6),
  },
  changeBody: { flex: 1, gap: normalize(2) },
  changeNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  changeName: {
    flexShrink: 1,
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  changeNameRemoved: {
    color: '#646B78',
    textDecorationLine: 'line-through',
  },
  changeTag: {
    paddingHorizontal: normalize(7),
    paddingVertical: normalize(2),
    borderRadius: normalize(6),
  },
  changeTagText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
  changeOldTime: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    fontVariant: ['tabular-nums'],
    color: '#646B78',
  },
  changeTime: {
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  changeSame: {
    paddingTop: normalize(10),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },

  // 이어지거나 취소한 제안
  folded: {
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  foldedHead: {
    minHeight: normalize(52),
    paddingHorizontal: normalize(14),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  foldedTitle: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  foldedSummary: {
    flex: 1,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  foldedBody: {
    paddingHorizontal: normalize(14),
    paddingBottom: normalize(12),
  },

  // 일정을 저장하기 전에는 쓸 수 없다
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    paddingHorizontal: normalize(38),
    paddingBottom: normalize(40),
  },
  emptyTitle: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  emptyBody: {
    fontSize: normalize(14),
    lineHeight: normalize(21),
    textAlign: 'center',
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },

  // 밑줄 입력칸
  foot: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  footLine: {
    height: 1,
    marginBottom: normalize(12),
    backgroundColor: '#E5E7EB',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: normalize(8),
  },
  input: {
    flex: 1,
    minHeight: normalize(44),
    maxHeight: normalize(110),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(10),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    textAlignVertical: 'center',
  },
  send: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#1344FF',
  },
  sendOff: { backgroundColor: '#E5E7EB' },
  disclaimer: {
    marginTop: normalize(8),
    textAlign: 'center',
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
});
