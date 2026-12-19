import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';
import { CREATE_BUTTON_COLLAPSED } from '../../itinerary/utils/createButtonCollapse';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F3F5',
  },
  body: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  // 시안(여행기 C): 오른쪽·아래 16, 높이 48, 그림자는 떠 있는 단추라 진하게(0.16).
  createButton: {
    position: 'absolute',
    right: normalize(16),
    bottom: normalize(16),
    height: normalize(CREATE_BUTTON_COLLAPSED),
    borderRadius: normalize(24),
    backgroundColor: '#1344FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
  },

  // 시안(여행기 B): 검색칸과 '필터' 단추. 흰 바탕 한 줄, 둘 다 높이 40에 모서리 12의 회색 면이다.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingTop: normalize(8),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  searchField: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    height: normalize(40),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  filterButton: {
    // 개수 배지를 이 단추 모서리에 얹는 기준이다.
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    height: normalize(40),
    paddingHorizontal: normalize(12),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  filterButtonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  // 걸어 둔 조건 수. 경고가 아니라 상태라서 파랑 대신 검정이다.
  // 단추 오른쪽 위 모서리에 얹어, 개수가 붙어도 단추 너비가 변하지 않는다.
  filterBadge: {
    position: 'absolute',
    top: normalize(-7),
    right: normalize(-5),
    minWidth: normalize(20),
    height: normalize(20),
    paddingHorizontal: normalize(5),
    borderRadius: normalize(10),
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1A1A',
  },
  filterBadgeText: {
    fontSize: normalize(11),
    lineHeight: normalize(13),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },

  filterBody: {
    flexShrink: 1,
  },
  filterBodyContent: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(20),
  },
  filterSection: {},
  // 섹션 사이는 여백만이 아니라 선으로 나눈다.
  filterSectionLine: {
    paddingBottom: normalize(20),
    marginBottom: normalize(20),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterSectionLabel: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    marginBottom: normalize(14),
  },
  headerDivider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: '#E5E7EB',
  },
  // 목록과 아래 단추 사이 선. 단추 영역 위쪽 여백(12)을 거슬러 올라 목록 끝에 붙인다.
  footerDivider: {
    height: 1,
    marginTop: normalize(-12),
    marginBottom: normalize(12),
    backgroundColor: '#E5E7EB',
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(8),
  },
  resetLink: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  resetLinkText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  applyButton: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1344FF',
  },
  applyButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    color: '#FFFFFF',
  },
});
