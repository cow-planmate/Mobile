import { StyleSheet } from 'react-native';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';

export const COLORS = tokens.colors;

export const FONTS = tokens.fontFamily;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  scroll: {
    flex: 1,
    backgroundColor: tokens.colors.pageGround,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: normalize(12),
    paddingHorizontal: normalize(16),
    gap: normalize(12),
  },

  // 아래 수치는 '일정 생성 B 표지형' 시안의 값을 그대로 옮긴 것이다.
  // 시안 글자 13·15·17은 fontSize 토큰 단계에 없지만 시안 그대로 둔다.
  heroCard: {
    backgroundColor: tokens.colors.white,
    borderRadius: normalize(20),
    overflow: 'hidden',
  },
  heroPhotoArea: {
    height: normalize(200),
    backgroundColor: tokens.colors.border,
    overflow: 'hidden',
  },
  heroSlide: {
    height: '100%',
    overflow: 'hidden',
  },
  // 바뀌는 동안 앞 사진을 새 사진 위에 얹어 두고 흐리게 한다.
  heroFadeOut: {
    ...StyleSheet.absoluteFillObject,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroCounter: {
    position: 'absolute',
    top: normalize(12),
    right: normalize(12),
    height: normalize(26),
    paddingHorizontal: normalize(10),
    borderRadius: normalize(13),
    backgroundColor: tokens.colors.white,
    justifyContent: 'center',
  },
  heroCounterText: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  heroInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingTop: normalize(14),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(16),
  },
  heroInfoText: {
    flex: 1,
    minWidth: 0,
    gap: normalize(2),
  },
  placeAsk: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
  },
  placeTitle: {
    fontSize: normalize(tokens.fontSize.l),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    letterSpacing: -0.5,
  },
  pickButton: {
    height: normalize(44),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.primaryTint,
    justifyContent: 'center',
  },
  pickButtonText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
  heroEmpty: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(24),
  },
  heroEmptyTitle: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    textAlign: 'center',
  },
  heroEmptyDesc: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textLabel,
    textAlign: 'center',
    lineHeight: normalize(18),
    marginTop: normalize(5),
  },

  formCard: {
    backgroundColor: tokens.colors.white,
    borderRadius: normalize(20),
    // 칸마다 높이 60 안에서 글자가 가운데에 있어 위아래 빈 공간이 이미 크다. 안쪽 여백은 조금만 둔다.
    paddingVertical: normalize(4),
    paddingHorizontal: normalize(16),
  },
  formRow: {
    minHeight: normalize(60),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  // 항목 사이 선. 아이콘 왼쪽 끝부터 카드 오른쪽 끝까지 이어진다.
  formDivider: {
    height: 1,
    backgroundColor: tokens.colors.border,
  },
  formRowLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  formRowLabelText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  formRowValue: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  formRowPlaceholder: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
  },

  submitButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: normalize(8),
    backgroundColor: tokens.colors.primary,
  },
  submitButtonMuted: {
    backgroundColor: tokens.colors.disabled,
  },
  submitButtonText: {
    fontSize: normalize(17),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
    letterSpacing: -0.3,
  },
  // 회색 면(#E5E7EB) 위라 textMuted(대비 약 3.9)는 흐리다. textLabel로 진하게 해 약 6.1을 맞춘다.
  submitButtonTextMuted: {
    color: tokens.colors.textLabel,
  },
});
