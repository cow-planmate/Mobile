import { StyleSheet } from 'react-native';
import { normalize } from '../../../utils/normalize';

export const styles = StyleSheet.create({
  list: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
  },
  row: {
    height: normalize(56),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  text: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  textDanger: { color: '#DC2626' },
});
