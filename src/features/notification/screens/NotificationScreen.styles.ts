import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1, paddingVertical: normalize(8) },
  // 목록의 위 여백 8과 합쳐 탭에서 12 떨어진다.
  offNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
    marginTop: normalize(4),
    marginBottom: normalize(12),
    marginHorizontal: normalize(16),
    paddingVertical: normalize(14),
    paddingLeft: normalize(16),
    paddingRight: normalize(12),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
  },
  offDescription: {
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  turnOn: {
    minHeight: 44,
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  turnOnText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  // 구분선 없이 위아래 여백으로 한 건씩 나눈다.
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingVertical: normalize(14),
    paddingHorizontal: normalize(16),
  },
  icon: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(20),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F3F5',
  },
  texts: { flex: 1, minWidth: 0 },
  label: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  description: {
    marginTop: normalize(2),
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  planName: { fontFamily: 'Pretendard-SemiBold', color: '#1A1A1A' },
  chevron: { height: normalize(40), justifyContent: 'center' },
  bones: { flex: 1, gap: normalize(10), paddingTop: normalize(4) },
  // 빈 화면 안내는 남은 자리 가운데에 둔다.
  fill: { flex: 1, paddingBottom: normalize(40) },
  // 한쪽만 못 받았을 때 받은 목록 아래에 붙는 안내.
  partialFailure: { paddingVertical: normalize(24) },
});
