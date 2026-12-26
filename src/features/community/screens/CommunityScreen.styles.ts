import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const COLORS = {
  primary: '#1344FF',
  text: '#1A1A1A',
  textSecondary: '#666666',
  textTertiary: '#6B7280',
  border: '#E5E7EB',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  white: '#FFFFFF',
};

export const styles = StyleSheet.create({
  // 목록이 짧아도 아래가 회색으로 남지 않게 흰 바탕으로 둔다.
  // 시안(커뮤니티 A): 바탕은 회색, 뜨는 글 카드와 글 목록 면만 흰색.
  container: {
    flex: 1,
    backgroundColor: '#F1F3F5',
  },

  listHeaderContainer: {
    gap: normalize(12),
    paddingTop: normalize(12),
  },

  // 글자 단계: 글 제목·탭 16 / 순위 글 14 / 보조 12.
  // 화면 이름은 아래 내비바가 이미 보여 주므로 제목을 따로 두지 않는다.

  // 흰 면의 윗부분: 윗모서리 24를 온전히 그리려면 띠 높이가 24 이상이어야 한다(낮으면 높이만큼만 둥글어진다).
  sectionTop: {
    marginBottom: normalize(-1),
    height: normalize(24),
    borderTopLeftRadius: normalize(24),
    borderTopRightRadius: normalize(24),
    backgroundColor: '#FFFFFF',
  },

  // 시안(커뮤니티 C) 고정 바: 헤더 아래 흰 바탕 한 줄. 위 4 · 옆 16 · 아래 12, 칸 사이 8.
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingTop: normalize(8),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  topBarSpacer: { flex: 1 },
  // 게시판 토글: 높이 40에 모서리 12 안에 높이 32에 모서리 8 칸. 고른 칸만 흰 면에 굵게. 여행기 상단바와 같은 굴곡.
  boardToggle: {
    flexDirection: 'row',
    gap: normalize(2),
    height: normalize(40),
    padding: normalize(4),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  toggleTab: {
    height: normalize(32),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTabOn: {
    backgroundColor: '#FFFFFF',
  },
  toggleText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#6B7280',
  },
  toggleTextOn: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  searchPill: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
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
  // 걸어 둔 조건 수. 경고가 아니라 상태라서 검정이고, 단추 모서리에 얹어 너비가 변하지 않는다.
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
    fontSize: normalize(12),
    lineHeight: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  // 검색 아이콘을 누르면 토글 자리까지 늘어나는 검색칸.
  searchOpen: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    height: normalize(40),
    paddingLeft: normalize(14),
    paddingRight: normalize(12),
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

  // 필터 시트. 여행기 상세 필터와 같은 간격·선을 쓴다.
  filterBody: {
    flexShrink: 1,
  },
  filterBodyContent: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(20),
  },
  filterSection: {},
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

  // 옆 16을 비워 목록 면이 화면 가장자리에서 떨어지게 한다. 아래는 listFootRoom이 채운다.
  postList: {
    paddingHorizontal: normalize(16),
  },
  // 글 사이 선. 선 옆 빈 자리에 바탕 회색이 비치지 않게 흰 면을 깐다.
  // 위아래 1씩 겹쳐 그린다. 좌표가 소수로 나뉠 때 글 사이로 바탕 회색이 한 줄 비치는 것을 막는다.
  separatorFace: {
    backgroundColor: '#FFFFFF',
    marginVertical: normalize(-1),
    paddingVertical: normalize(1),
  },
  // 흰 면의 아랫부분: 윗부분(sectionTop)과 짝을 이루는 높이 24의 띠.
  listFootClose: {
    marginTop: normalize(-1),
    height: normalize(24),
    borderBottomLeftRadius: normalize(24),
    borderBottomRightRadius: normalize(24),
    backgroundColor: '#FFFFFF',
  },
  listFootRoom: {
    height: normalize(96),
  },

  listFooterLoading: {
    backgroundColor: '#FFFFFF',
    paddingVertical: normalize(20),
    alignItems: 'center',
  },
  // 흰 면 안의 납작한 회색 카드(여행기 상태 카드와 같은 모양).
  listStateBox: {
    marginHorizontal: normalize(16),
    marginTop: normalize(8),
    marginBottom: normalize(8),
    paddingVertical: normalize(32),
    borderRadius: normalize(16),
    borderWidth: 0,
    flexGrow: 0,
    backgroundColor: '#F8F9FA',
  },
  // 글이 없을 때의 안내 카드. 여행기 안내 카드와 같은 모양으로 회색 바탕에 흰 카드 한 장이다.
  listStateCard: {
    paddingVertical: normalize(32),
    borderRadius: normalize(24),
    borderWidth: 0,
    flexGrow: 0,
  },
  listEmptyFace: {
    backgroundColor: '#FFFFFF',
  },
});
