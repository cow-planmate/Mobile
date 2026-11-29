import { StyleSheet } from 'react-native';
import { tokens } from '../../../../theme/tokens';
import { normalize } from '../../../../utils/normalize';
import { sheetTitle } from '../../../../theme/typography';

export const COLORS = tokens.colors;
export const DANGER = tokens.colors.danger;

export const styles = StyleSheet.create({
  overlay: { flex: 1 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  popupLayer: { flex: 1 },
  popupRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(20),
  },
  // maxHeight: '100%'는 부모의 패딩까지 포함한 높이를 기준으로 풀려서, 카드가
  // 안전 영역 여백 밖으로 넘쳐 위가 잘렸다. flexShrink는 패딩을 뺀 자리에
  // 맞춰 줄어드므로 상태바를 침범하지 않는다.
  popup: {
    width: '100%',
    maxWidth: normalize(420),
    height: normalize(560),
    flexShrink: 1,
    borderRadius: normalize(18),
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: normalize(16),
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: normalize(4),
    paddingBottom: normalize(12),
    marginBottom: normalize(12),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  heading: { flex: 1 },
  // 공용 시트 제목보다 한 단계 키운다. 창에 제목 말고 머릿글이 따로 없어서다.
  title: {
    ...sheetTitle,
    fontSize: normalize(tokens.fontSize.l),
    lineHeight: normalize(26),
  },
  // 누르는 자리는 44를 지키되, 위아래를 제목 줄 높이(26)만큼만 차지하게 해서
  // 단추가 제목 줄을 늘려 구분선이 밀려 내려가지 않게 한다.
  closeButton: {
    width: normalize(44),
    height: normalize(44),
    marginVertical: normalize(-9),
    marginRight: normalize(-9),
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: normalize(16),
    marginTop: normalize(14),
  },
  scopeHint: {
    paddingHorizontal: normalize(2),
    paddingTop: normalize(10),
    paddingBottom: normalize(10),
    fontSize: normalize(tokens.fontSize.xs),
    lineHeight: normalize(18),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.textSecondary,
  },
  listScroll: { flex: 1 },
  list: { paddingBottom: normalize(2) },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(52),
    paddingVertical: normalize(4),
    paddingLeft: normalize(2),
    backgroundColor: COLORS.white,
    paddingRight: normalize(4),
    marginBottom: normalize(6),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: normalize(12),
  },
  // 웹은 끌고 있는 줄을 파란 면(#EFF6FF)과 반투명 파란 테두리로 알린다.
  // 안드로이드는 elevation만 읽으므로 짙은 그림자 대신 sm 한 단계만 얹는다.
  itemRowActive: {
    ...tokens.shadows.sm,
    backgroundColor: COLORS.primarySurface,
    borderColor: 'rgba(19, 68, 255, 0.3)',
  },
  itemToggle: {
    flex: 1,
    minHeight: normalize(44),
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: normalize(20),
    height: normalize(20),
    borderWidth: 2,
    borderRadius: normalize(6),
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  itemText: {
    flex: 1,
    marginLeft: normalize(11),
    fontSize: normalize(tokens.fontSize.s),
    lineHeight: normalize(21),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.text,
  },
  itemTextChecked: {
    color: COLORS.textSecondary,
    textDecorationLine: 'line-through',
  },
  itemAction: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: normalize(44),
    minHeight: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 바깥 껍데기는 쌓임 순서만 맡는다. itemRow의 marginBottom이 이 껍데기 높이에
  // 들어가서, 여기에 배경을 주면 파란 면이 카드보다 6px 아래로 삐져나온다.
  draggedItem: { zIndex: 2 },
  itemEditInput: {
    flex: 1,
    minHeight: normalize(44),
    paddingVertical: normalize(4),
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.text,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primary,
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: normalize(12),
  },
  emptyTitle: {
    fontSize: normalize(tokens.fontSize.s),
    lineHeight: normalize(20),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.textSecondary,
  },
  stateText: {
    marginTop: normalize(10),
    textAlign: 'center',
    fontSize: normalize(tokens.fontSize.s),
    lineHeight: normalize(20),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.textSecondary,
  },
  retryButton: {
    marginTop: normalize(14),
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    borderRadius: normalize(12),
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  retryLabel: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.medium,
    color: COLORS.text,
  },
  // 키보드가 열려도 가리지 않게 목록 위에 둔다.
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: normalize(12),
  },
  input: {
    flex: 1,
    height: normalize(44),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.regular,
    color: COLORS.text,
  },
  addButton: {
    marginLeft: normalize(8),
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: COLORS.primary,
  },
  addButtonDisabled: { backgroundColor: COLORS.disabled },
});
