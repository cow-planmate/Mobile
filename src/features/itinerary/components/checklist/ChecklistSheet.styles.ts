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
/** 여행 준비 창 높이. 편집 화면의 다른 창(접속자 등)도 이 높이에 맞춘다. */
export const CHECKLIST_POPUP_HEIGHT = normalize(560);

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
    height: CHECKLIST_POPUP_HEIGHT,
    flexShrink: 1,
    borderRadius: normalize(20),
    paddingHorizontal: normalize(20),
    paddingBottom: normalize(16),
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    shadowColor: COLORS.text,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: normalize(14),
    paddingBottom: normalize(4),
    marginRight: normalize(-12),
  },
  heading: { flex: 1 },
  // 공용 시트 제목보다 한 단계 키운다. 창에 제목 말고 머릿글이 따로 없어서다.
  title: {
    ...{
      fontSize: normalize(18),
      fontFamily: 'Pretendard-Bold',
      color: '#1A1A1A',
      letterSpacing: -0.4,
    },
    fontSize: normalize(20),
    lineHeight: normalize(26),
  },
  // 누르는 자리는 44를 지키되, 위아래를 제목 줄 높이(26)만큼만 차지하게 해서
  // 단추가 제목 줄을 늘려 구분선이 밀려 내려가지 않게 한다.
  closeButton: {
    width: normalize(44),
    height: normalize(44),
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
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  listScroll: { flex: 1 },
  // 항목마다 상자를 두르지 않고 목록 전체를 상자 하나로 묶는다. 줄 사이는
  // 위쪽 선으로만 나눈다. 둥근 모서리 밖으로 줄 배경이 삐져나오지 않게 자른다.
  list: {},
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: normalize(52),
    marginBottom: normalize(6),
    paddingVertical: normalize(2),
    paddingLeft: normalize(2),
    // 삭제 단추의 오른쪽 터치 확장(8)이 줄 안에 들어오게 둔다.
    paddingRight: normalize(8),
    borderRadius: normalize(12),
    backgroundColor: '#F8F9FA',
  },
  itemRowDivided: {},
  // 챙긴 항목은 바탕을 한 단계 가라앉혀 남은 항목과 갈라 보이게 한다.
  itemRowChecked: {},
  // 웹은 끌고 있는 줄을 파란 면(#EFF6FF)으로 알린다.
  // 안드로이드는 elevation만 읽으므로 짙은 그림자 대신 sm 한 단계만 얹는다.
  itemRowActive: {
    ...{
      shadowColor: '#1A1A1A',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.04,
      shadowRadius: 3,
      elevation: 1,
    },
    backgroundColor: COLORS.primarySurface,
  },
  itemToggle: {
    flex: 1,
    minHeight: normalize(44),
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: normalize(22),
    height: normalize(22),
    borderWidth: 2,
    borderRadius: normalize(6),
    backgroundColor: COLORS.white,
    borderColor: '#D1D5DB',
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
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.text,
  },
  itemTextChecked: {
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  itemAction: {
    width: normalize(44),
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 수정·삭제는 붙여 짝으로 보이게 폭을 줄인다. 모자란 터치 폭은 바깥쪽
  // hitSlop(8)으로 채워 44를 지키고, 두 단추끼리는 겹치지 않게 한다.
  itemActionCompact: {
    width: normalize(36),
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
  // 바깥 껍데기는 쌓임 순서만 맡는다. 끄는 줄의 면 색은 itemRowActive가 맡는다.
  draggedItem: { zIndex: 2 },
  itemEditInput: {
    flex: 1,
    minHeight: normalize(44),
    paddingVertical: normalize(4),
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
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
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Regular',
    color: COLORS.textSecondary,
  },
  stateText: {
    marginTop: normalize(10),
    textAlign: 'center',
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Regular',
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
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: COLORS.text,
  },
  // 키보드가 열려도 가리지 않게 목록 위에 둔다. 위(탭·설명과 10씩)보다 아래를
  // 넓혀 탭·입력은 한 묶음, 목록은 따로로 읽히게 한다.
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: normalize(16),
  },
  input: {
    flex: 1,
    height: normalize(44),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: COLORS.pageGround,
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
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
  addButtonDisabled: { backgroundColor: '#E5E7EB' },
});
