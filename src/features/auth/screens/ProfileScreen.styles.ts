import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';
import { tokens } from '../../../theme/tokens';

export const COLORS = {
  primary: tokens.colors.primary,
  primaryTint: tokens.colors.primaryTint,
  sub: tokens.colors.sub,
  background: tokens.colors.background,
  card: tokens.colors.white,
  text: tokens.colors.text,
  textSecondary: tokens.colors.textSecondary,
  placeholder: tokens.colors.textTertiary,
  border: tokens.colors.border,
  borderLight: tokens.colors.borderLight,
  white: tokens.colors.white,
  error: tokens.tones.danger.fg,
  surface: tokens.colors.surface,
  pageGround: tokens.colors.pageGround,
};

export const FONTS = tokens.fontFamily;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.pageGround,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.pageGround,
  },
  loadErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.pageGround,
    paddingHorizontal: normalize(32),
  },
  loadErrorText: {
    fontFamily: FONTS.medium,
    fontSize: normalize(15),
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: normalize(16),
  },
  loadErrorButton: {
    backgroundColor: COLORS.borderLight,
    borderRadius: normalize(12),
    paddingHorizontal: normalize(24),
    height: normalize(44),
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadErrorButtonText: {
    fontFamily: FONTS.semibold,
    fontSize: normalize(14),
    color: COLORS.textSecondary,
  },
  scrollGround: {
    backgroundColor: COLORS.pageGround,
  },
  // 덩어리 사이만 회색 띠로 벌리고, 마지막 덩어리 아래로 남는 자리는 흰색이다.
  // 바탕을 통째로 회색으로 두면 내용이 짧은 갈래에서 화면 절반이 회색으로 뜬다.
  scrollContainer: {
    flexGrow: 1,
    gap: normalize(10),
    paddingHorizontal: normalize(12),
    paddingTop: normalize(10),
    paddingBottom: normalize(28),
    backgroundColor: COLORS.pageGround,
  },

  avatarImage: {
    width: normalize(76),
    height: normalize(76),
    borderRadius: normalize(38),
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  experienceSection: {
    marginBottom: normalize(16),
  },
  experienceLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: normalize(6),
  },
  experienceTitle: {
    fontSize: normalize(12),
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  experienceValue: {
    fontSize: normalize(11),
    color: COLORS.placeholder,
  },
  progressBarTrack: {
    height: normalize(6),
    backgroundColor: COLORS.border,
    borderRadius: normalize(3),
    width: '100%',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: normalize(3),
  },
  statBlock: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: normalize(11),
    color: COLORS.textSecondary,
  },

  achievementCard: {
    backgroundColor: COLORS.surface,
    borderRadius: normalize(16),
    padding: normalize(20),
    marginHorizontal: normalize(16),
    marginTop: normalize(16),
    borderWidth: 1,
    borderColor: COLORS.placeholder,
    borderStyle: 'dashed',
  },
  achievementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: normalize(16),
  },
  achievementTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  achievementTitle: {
    fontSize: normalize(16),
    fontWeight: 'bold',
    color: COLORS.text,
  },
  achievementProgressBadge: {
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: normalize(8),
    paddingVertical: normalize(2),
    borderRadius: normalize(12),
  },
  achievementProgressText: {
    fontSize: normalize(10),
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  badgeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(8),
  },
  achievementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(6),
    borderRadius: normalize(8),
    gap: normalize(4),
  },
  badgeText: {
    fontSize: normalize(11),
    fontWeight: 'bold',
  },

  avatarEditImage: {
    width: normalize(68),
    height: normalize(68),
    borderRadius: normalize(34),
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  avatarEditPlaceholder: {
    width: normalize(68),
    height: normalize(68),
    borderRadius: normalize(34),
    borderWidth: 2,
    borderColor: COLORS.white,
    backgroundColor: COLORS.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBadgeBox: {
    position: 'relative',
    width: normalize(68),
    height: normalize(68),
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(11),
    backgroundColor: tokens.colors.text,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  avatarUploadingText: {
    fontSize: normalize(11),
    fontFamily: FONTS.medium,
    color: COLORS.primary,
    marginTop: normalize(4),
  },
  inputGroup: {
    marginBottom: normalize(12),
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: normalize(6),
  },
  inputLabel: {
    fontSize: normalize(12),
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: normalize(6),
  },
  inputLabelHint: {
    fontSize: normalize(11),
    fontWeight: '400',
    color: COLORS.placeholder,
  },
  readOnlyEmailWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: normalize(40),
    borderRadius: normalize(8),
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    paddingHorizontal: normalize(12),
  },
  readOnlyEmailText: {
    fontSize: normalize(13),
    color: tokens.colors.textSecondary,
    flex: 1,
    marginRight: normalize(8),
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: normalize(8),
    paddingHorizontal: normalize(12),
    height: normalize(40),
    fontSize: normalize(13.5),
    color: COLORS.text,
  },
  inputError: {
    borderColor: tokens.tones.danger.fg,
  },
  inputFeedback: {
    marginTop: normalize(6),
    fontSize: normalize(11.5),
    fontFamily: FONTS.medium,
  },
  inputFeedbackError: {
    color: tokens.tones.danger.fg,
  },
  inputFeedbackSuccess: {
    color: tokens.tones.success.fg,
  },

  pickerField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: normalize(40),
  },
  pickerFieldText: {
    fontSize: normalize(13),
    color: COLORS.text,
  },
  pickerFieldPlaceholder: {
    color: COLORS.placeholder,
  },
  textInputDisabled: {
    backgroundColor: COLORS.surface,
    color: COLORS.placeholder,
    borderColor: COLORS.border,
  },
  rowInputWrap: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  checkButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: normalize(8),
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: normalize(12),
    height: normalize(40),
    backgroundColor: tokens.colors.surface,
  },
  checkButtonText: {
    fontSize: normalize(12),
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },
  twoColumnRow: {
    flexDirection: 'row',
    marginBottom: normalize(8),
  },
  genderSelectTrack: {
    flexDirection: 'row',
    gap: normalize(4),
    height: normalize(40),
    width: '100%',
    backgroundColor: tokens.colors.borderLight,
    borderRadius: normalize(8),
    padding: normalize(3),
  },
  genderOptionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: normalize(6),
  },
  genderOptionActive: {
    backgroundColor: COLORS.primary,
  },
  genderOptionText: {
    fontSize: normalize(12.5),
    color: tokens.colors.textSecondary,
    fontWeight: '600',
  },
  genderOptionActiveText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: normalize(10),
    height: normalize(42),
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  saveButtonText: {
    fontSize: normalize(14.5),
    fontWeight: 'bold',
    color: COLORS.white,
  },
  editFooterWrap: {
    width: '100%',
    alignItems: 'center',
  },
  editPasswordLink: {
    paddingTop: normalize(10),
    paddingBottom: normalize(2),
    alignItems: 'center',
  },
  editPasswordLinkText: {
    fontSize: normalize(12),
    fontFamily: FONTS.medium,
    color: tokens.colors.textSecondary,
  },
  resignLinkButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: normalize(48),
    borderRadius: normalize(12),
    backgroundColor: tokens.tones.danger.bg,
    borderWidth: 1,
    borderColor: tokens.tones.danger.fg,
    marginTop: normalize(10),
    marginBottom: normalize(16),
  },
  resignLinkText: {
    fontSize: normalize(13),
    color: COLORS.error,
    fontWeight: '600',
  },
  keyboardAvoidingWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  noPlanText: {
    fontSize: normalize(12),
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: normalize(10),
  },
  createPlanLink: {
    fontSize: normalize(13),
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  noPastRecordText: {
    fontSize: normalize(12),
    color: COLORS.placeholder,
    textAlign: 'center',
    paddingVertical: normalize(16),
  },

  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  addTaskButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: normalize(8),
    paddingVertical: normalize(8),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: normalize(8),
    backgroundColor: COLORS.white,
  },
  addTaskButtonText: {
    fontSize: normalize(12),
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  sectionSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: normalize(12),
    gap: normalize(4),
  },
  sectionSubtitleText: {
    fontSize: normalize(13),
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },

  editModeHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  editActionSelectAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(40),
  },
  selectAllCheckSquare: {
    width: normalize(20),
    height: normalize(20),
    borderWidth: 2,
    borderColor: tokens.colors.borderStrong,
    borderRadius: normalize(6),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  selectAllCheckSquareChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  editActionSelectAllText: {
    fontSize: normalize(tokens.fontSize.s),
    color: COLORS.text,
    fontFamily: tokens.fontFamily.semibold,
  },
  editActionDeleteSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(36),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(10),
    backgroundColor: tokens.tones.danger.bg,
  },
  editActionDeleteSelectedText: {
    fontSize: normalize(13),
    color: tokens.tones.danger.fg,
    fontFamily: tokens.fontFamily.bold,
    fontVariant: ['tabular-nums'],
  },
  editActionCancel: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(6),
  },
  editActionCancelText: {
    fontSize: normalize(11),
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
  cardCheckboxSquare: {
    width: normalize(22),
    height: normalize(22),
    borderWidth: 2,
    borderColor: tokens.colors.borderStrong,
    borderRadius: normalize(6),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  editSubToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: normalize(10),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(6),
    borderRadius: normalize(14),
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(16),
    height: normalize(56),
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: normalize(18),
    fontFamily: FONTS.bold,
    fontWeight: 'bold',
    color: COLORS.text,
  },

  // 첫 화면은 제목 없이 뒤로 가기 단추만 맨 위 왼쪽에 고정한다. 줄 전체가 아니라 단추만 떠
  // 있어서, 굴러 올라오는 카드가 줄 가장자리에서 잘리지 않고 단추 뒤로 지나간다.
  homeBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(8),
  },
  // 카드 위를 지날 때도 화살표가 읽히도록 바탕색 원을 깐다. 가만히 있을 때는 바탕과 같아 보이지 않는다.
  backButton: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(22),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pageGround,
  },
  // 사진·이름 줄 전체가 프로필 수정으로 들어가는 단추다.
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
    padding: normalize(18),
    borderRadius: normalize(20),
    backgroundColor: COLORS.white,
  },

  headerSpacer: {
    width: 28,
  },
  achievementCardDisabled: {
    opacity: 0.6,
  },
  flex1: {
    flex: 1,
  },
  flex1MarginRight12: {
    flex: 1,
    marginRight: 12,
  },

  // ── 마이페이지 재설계: S2 틀 ──
  // 카드와 그림자를 걷어내고 흰 바탕 위에 1px 선과 8px 띠로만 나눈다.
  profileAvatar: {
    width: normalize(56),
    height: normalize(56),
    borderRadius: normalize(28),
    backgroundColor: COLORS.border,
  },
  profileAvatarFallback: {
    width: normalize(56),
    height: normalize(56),
    borderRadius: normalize(28),
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileNameBlock: {
    flex: 1,
    minWidth: 0,
    gap: normalize(2),
  },
  profileName: {
    fontSize: normalize(tokens.fontSize.l),
    fontFamily: FONTS.bold,
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  profileEmail: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: FONTS.regular,
    color: tokens.colors.textMuted,
  },
  profileMeta: {
    fontSize: normalize(11.5),
    color: COLORS.placeholder,
    marginTop: normalize(3),
  },
  profileEditText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: FONTS.semibold,
    color: tokens.colors.textLabel,
  },
  profileStatRow: {
    flexDirection: 'row',
    marginTop: normalize(13),
    gap: normalize(22),
  },
  profileStat: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  profileStatNumber: {
    fontSize: normalize(17),
    fontFamily: FONTS.bold,
    color: COLORS.text,
    marginRight: normalize(5),
    letterSpacing: -0.3,
  },
  profileStatLabel: {
    fontSize: normalize(11.5),
    color: COLORS.placeholder,
  },
  tasteRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    backgroundColor: COLORS.white,
  },
  tasteHeading: {
    fontSize: normalize(11),
    fontFamily: FONTS.bold,
    color: COLORS.placeholder,
    marginBottom: normalize(5),
  },
  tasteText: {
    fontSize: normalize(12),
    color: COLORS.text,
    lineHeight: normalize(20),
  },
  tasteLabel: {
    fontSize: normalize(11),
    fontFamily: FONTS.bold,
    color: COLORS.placeholder,
  },
  tasteDivider: {
    color: COLORS.border,
  },
  // 여행 일정 탭은 시안 B처럼 좌우 16에 맞춘다. 스크롤 바깥 여백 12에 4를 더한다.
  travelBody: {
    paddingHorizontal: normalize(4),
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: normalize(4),
    paddingVertical: normalize(8),
  },
  planList: {
    marginTop: normalize(12),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(16),
    backgroundColor: COLORS.white,
  },
  planDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  sectionHeaderAction: {
    fontSize: normalize(12.5),
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  manageButton: {
    height: normalize(36),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(18),
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  manageButtonText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  manageCancelButtonText: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textLabel,
  },

  // ── 마이페이지 재설계: 일정 행(R3) ──
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    paddingVertical: normalize(16),
  },
  planOwnership: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textMuted,
  },
  planOwnershipInvited: {
    color: tokens.colors.primary,
  },
  planRail: {
    width: normalize(60),
    minHeight: normalize(60),
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(2),
    borderRadius: normalize(14),
    backgroundColor: COLORS.surface,
  },
  planRailValue: {
    fontSize: normalize(tokens.fontSize.ml),
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  planRailValuePast: {
    color: tokens.colors.textMuted,
  },
  planRailCaption: {
    fontSize: normalize(11),
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  planBody: {
    flex: 1,
    minWidth: 0,
    gap: normalize(2),
  },
  planTitle: {
    fontSize: normalize(17),
    fontFamily: FONTS.bold,
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  planMeta: {
    fontSize: normalize(13),
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  planMetaStrong: {
    color: COLORS.textSecondary,
    fontFamily: FONTS.bold,
  },
  // 준비물은 막대 하나로만 말한다(C1). 항목을 펼치면 일정보다 준비물이 커진다.
  planChecklist: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginTop: normalize(6),
    minHeight: normalize(32),
  },
  planChecklistLabel: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textLabel,
  },
  planChecklistTrack: {
    flex: 1,
    height: normalize(6),
    borderRadius: normalize(3),
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  planChecklistFill: {
    height: '100%',
    borderRadius: normalize(3),
    backgroundColor: COLORS.primary,
  },
  // 파랑은 이 화면에서 '누를 수 있다'는 뜻이다. 편집·일정 관리와 같은 신호다.
  planChecklistCount: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  planRowMenu: {
    width: normalize(44),
    height: normalize(44),
    marginRight: normalize(-10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  planEmpty: {
    marginTop: normalize(12),
    paddingHorizontal: normalize(20),
    paddingVertical: normalize(32),
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    borderRadius: normalize(16),
    backgroundColor: COLORS.white,
  },
  noPlanTitle: {
    fontSize: normalize(14.5),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    marginTop: normalize(4),
  },
  noPlanDescription: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textTertiary,
    textAlign: 'center',
    marginBottom: normalize(4),
  },
  createPlanCardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    backgroundColor: tokens.colors.primary,
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(9.5),
    borderRadius: normalize(10),
    marginTop: normalize(4),
  },
  createPlanCardButtonText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
  // ---- 프로필 수정 팝업 ----
  editBody: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(4),
  },
  avatarBlock: {
    alignItems: 'center',
    gap: normalize(8),
    paddingBottom: normalize(18),
  },
  avatarChangeText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.primary,
  },
  checkButtonTextOff: {
    color: tokens.colors.textTertiary,
  },
  // 여는 줄들을 한 묶음으로 세워 단추가 여럿 개 떠 있는 모양을 없앨다.
  linkList: {
    marginTop: normalize(4),
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(12),
    paddingVertical: normalize(13),
    borderTopWidth: 1,
    borderTopColor: tokens.colors.borderLight,
  },
  linkLabel: {
    fontSize: normalize(13.5),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.text,
  },
  linkValue: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.primary,
  },
  linkValueOff: {
    color: tokens.colors.textTertiary,
  },
  disabledOpacity: {
    opacity: 0.4,
  },
  iconSpacingSmall: {
    marginRight: normalize(4),
  },

  // ── 하단 회원탈퇴 ──
  // 자주 누르는 로그아웃과 떨어뜨려 맨 아래에 조용히 둔다. 높이는 터치 기준 44.
  resignAction: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: normalize(44),
    paddingHorizontal: normalize(8),
  },
  resignActionText: {
    fontSize: normalize(13),
    fontFamily: FONTS.medium,
    color: tokens.colors.textMuted,
  },

  // ── 프로필 수정 팝업: 비밀번호 설정 행 ──
  passwordSettingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(14),
    paddingVertical: normalize(12),
    borderRadius: tokens.radius.l,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    backgroundColor: tokens.colors.surface,
  },
  passwordSettingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  passwordSettingText: {
    fontSize: normalize(13.5),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.text,
  },
});
