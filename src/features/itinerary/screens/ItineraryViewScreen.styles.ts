import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  primaryTint: '#F0F4FF',
  background: '#FFFFFF',
  card: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  textMuted: '#6B7280',
  textLabel: '#4B5563',
  placeholder: '#6B7280',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  white: '#FFFFFF',
  surface: '#F8F9FA',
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
    backgroundColor: COLORS.white,
    paddingTop: 0,
  },
  topBarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(16),
    height: normalize(56),
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topBarBackButton: {
    padding: normalize(4),
  },
  topBarHeaderTitle: {
    fontSize: normalize(18),
    fontFamily: FONTS.bold,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  topBarSpacer: {
    width: normalize(28),
  },
  // 편집 화면 머리줄과 같은 여백·높이.
  topToolbar: {
    paddingLeft: normalize(4),
    paddingRight: normalize(12),
    backgroundColor: COLORS.white,
  },
  toolbarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(44),
  },
  toolbarBackButton: {
    width: normalize(40),
    height: normalize(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolbarLeftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  // 도구는 왼쪽부터. 편집은 제목 줄 오른쪽 끝의 연필 원이다.
  toolbarToolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: -normalize(6),
  },
  editButton: {
    paddingHorizontal: normalize(14),
    height: normalize(36),
    marginLeft: normalize(6),
    // 오른쪽 끝이 화면 끝에서 16dp 떨어지게 한다(머리줄 오른쪽 여백 12 + 4).
    marginRight: normalize(4),
    borderRadius: normalize(18),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  editButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: COLORS.white,
  },
  toolbarRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolbarTitleButton: {
    flexShrink: 1,
    minHeight: normalize(30),
    justifyContent: 'center',
  },
  toolbarTitleText: {
    fontSize: normalize(18),
    fontFamily: FONTS.bold,
    color: COLORS.text,
    letterSpacing: -0.4,
    lineHeight: normalize(24),
  },
  toolbarIconButton: {
    width: normalize(32),
    height: normalize(32),
    borderRadius: normalize(16),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  toolbarIconButtonPlain: {
    width: normalize(24),
    height: normalize(24),
    borderRadius: normalize(12),
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  toolbarIconButtonInfo: {
    backgroundColor: COLORS.border,
    borderColor: COLORS.border,
  },
  toolbarIconButtonOutlineBlue: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  toolbarIconButtonOutlineDark: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.placeholder,
    borderWidth: 1.5,
  },
  toolbarIconButtonFilledGray: {
    backgroundColor: COLORS.border,
    borderColor: COLORS.border,
  },
  toolbarIconButtonFilledBlue: {
    width: 'auto',
    minWidth: normalize(44),
    height: 'auto',
    minHeight: normalize(32),
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(6),
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  // 테두리와 바탕 없이 아이콘만. 편집 화면 도구 줄과 같다.
  toolbarIconButtonBare: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(12),
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  toolbarIconButtonEditText: {
    width: 'auto',
    minWidth: normalize(60),
    height: normalize(40),
    marginLeft: normalize(6),
    paddingHorizontal: normalize(20),
    borderRadius: normalize(20),
    borderWidth: 0,
    backgroundColor: '#EFF6FF',
  },
  toolbarEditText: {
    fontSize: normalize(15),
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  toolbarIconButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  toolbarActionText: {
    color: COLORS.white,
    fontSize: normalize(13),
    fontFamily: FONTS.bold,
  },
  toolbarIconButtonDisabled: {
    opacity: 0.55,
  },
  toolbarBadge: {
    position: 'absolute',
    top: normalize(-4),
    right: normalize(-4),
    minWidth: normalize(16),
    height: normalize(16),
    borderRadius: normalize(8),
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: normalize(3),
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  toolbarBadgeText: {
    color: COLORS.white,
    fontSize: normalize(9),
    fontFamily: FONTS.bold,
    lineHeight: normalize(12),
  },
  mapContainer: {
    height: '40%',
    paddingHorizontal: normalize(16),
    paddingTop: normalize(8),
    paddingBottom: normalize(4),
    backgroundColor: COLORS.background,
  },
  mapInner: {
    flex: 1,
    borderRadius: normalize(12),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  dayTabsWrapper: {
    position: 'relative',
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  dayTabsContainer: {
    alignItems: 'center',
    gap: normalize(6),
    paddingTop: normalize(6),
    paddingHorizontal: normalize(16),
  },
  dayTabsScroll: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  mapToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(7),
    backgroundColor: COLORS.primaryTint,
    borderRadius: normalize(20),
    marginLeft: normalize(5),
  },
  mapToggleButtonActive: {
    backgroundColor: COLORS.primary,
  },
  mapToggleButtonText: {
    fontSize: normalize(12),
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  mapToggleButtonTextActive: {
    color: COLORS.white,
  },
  // 편집 화면과 같은 밑줄 탭. 선택한 탭만 아래에 파란 선이 그어진다.
  dayTab: {
    height: normalize(36),
    paddingHorizontal: normalize(13),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    borderRadius: normalize(18),
  },
  dayTabSelected: {
    backgroundColor: '#374151',
  },
  dayTabUnselected: {
    backgroundColor: '#F1F3F5',
  },
  dayTabLabel: {
    textAlign: 'center',
    fontSize: normalize(13),
    color: COLORS.text,
    fontFamily: FONTS.semibold,
    lineHeight: normalize(15),
  },
  dayTabLabelSelected: {
    color: COLORS.white,
  },
  dayTabDayNumber: {
    fontSize: normalize(14),
    fontFamily: FONTS.bold,
    color: '#4B5563',
  },
  dayTabDayNumberSelected: {
    color: COLORS.white,
  },
  dayTabDateInline: {
    fontSize: normalize(13),
    fontFamily: FONTS.medium,
    color: '#4B5563',
    fontVariant: ['tabular-nums'],
  },
  dayTabDateInlineSelected: {
    color: COLORS.white,
  },
  // 편집 화면의 시간표 바탕과 같은 연회색. 흰 카드가 이 위에 놓인다.
  timelineStage: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F1F3F5',
  },
  timelineSceneBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.white,
    zIndex: 0,
  },
  timelineContentContainer: {
    paddingBottom: normalize(24),
    backgroundColor: 'transparent',
  },
  timelineCard: {},
  footer: {
    flexDirection: 'row',
    padding: normalize(20),
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerButton: {
    flex: 1,
    height: normalize(50),
    borderRadius: normalize(12),
    flexDirection: 'row',
    gap: normalize(6),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: normalize(5),
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footerButtonText: {
    fontSize: normalize(16),
    fontFamily: FONTS.bold,
    color: COLORS.text,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  confirmButtonText: {
    color: COLORS.white,
    fontFamily: FONTS.bold,
  },
  flex1: {
    flex: 1,
  },
  dayTabsFadeOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: normalize(24),
    zIndex: 10,
  },
  dayTabsFadeOverlayLeft: {
    left: 0,
  },
  dayTabsFadeOverlayRight: {
    right: 0,
  },
  loadErrorContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: normalize(32),
    gap: normalize(16),
  },
  loadErrorText: {
    fontSize: normalize(14),
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  loadErrorRetryButton: {
    paddingHorizontal: normalize(20),
    paddingVertical: normalize(10),
    borderRadius: normalize(10),
    backgroundColor: COLORS.primary,
  },
  loadErrorRetryText: {
    fontSize: normalize(14),
    fontFamily: FONTS.bold,
    color: COLORS.white,
  },
});
