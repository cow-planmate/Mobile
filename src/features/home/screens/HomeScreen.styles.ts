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

export const FONTS = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F3F5',
  },
  // 헤더 아래 흰 띠. 여행기·커뮤니티는 상단바가 이 자리를 채워, 헤더와 첫 카드 사이가 비슷하게 벌어진다.
  headerGap: {
    height: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    flex: 1,
    backgroundColor: '#F1F3F5',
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
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(24),
    overflow: 'hidden',
  },
  heroPhotoArea: {
    height: normalize(200),
    backgroundColor: '#E5E7EB',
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
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  heroCounterText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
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
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  placeTitle: {
    fontSize: normalize(20),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  pickButton: {
    height: normalize(44),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: '#F0F4FF',
    justifyContent: 'center',
  },
  pickButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
  },
  draftCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(24),
    paddingVertical: normalize(10),
    paddingHorizontal: normalize(16),
  },
  draftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    // 닫기 표시는 누르는 자리(44) 가운데에 있어, 눈에 보이는 오른쪽 여백을 맞추려고 당긴다.
    marginRight: normalize(-12),
  },
  draftText: {
    flex: 1,
    minWidth: 0,
    gap: normalize(2),
  },
  draftTitle: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  draftCount: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  draftResumeLargeText: {
    marginTop: normalize(8),
    marginBottom: normalize(4),
    alignItems: 'center',
  },
  draftDiscard: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: normalize(24),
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
    backgroundColor: '#E5E7EB',
  },
  formRowLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  formRowLabelText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  formRowValue: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
    fontVariant: ['tabular-nums'],
  },
  formRowPlaceholder: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },

  submitButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: normalize(8),
    backgroundColor: '#1344FF',
  },
  submitButtonMuted: {
    backgroundColor: '#E5E7EB',
  },
  submitButtonText: {
    fontSize: normalize(17),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  // 버튼이 막힌 이유. 위 간격(12)을 당겨 버튼에 붙여 읽히게 한다.
  submitHint: {
    marginTop: normalize(-4),
    textAlign: 'center',
    fontSize: normalize(12),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  // 회색 면(#E5E7EB) 위라 textMuted(대비 약 3.9)는 흐리다. textLabel로 진하게 해 약 6.1을 맞춘다.
  submitButtonTextMuted: {
    color: '#4B5563',
  },
});
