import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1, paddingVertical: normalize(8) },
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
