import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import WifiOff from 'lucide-react-native/dist/esm/icons/wifi-off';
import { normalize } from '../../../utils/normalize';

interface ProfileOfflineNoticeProps {
  onRetry: () => void;
}

/**
 * 인터넷이 없어 프로필을 아직 못 받았을 때 탭 아래 영역을 채우는 안내.
 *
 * 빈 프로필("사용자 / 이메일 없음")을 보여 주면 데이터가 지워진 것처럼 읽혀서,
 * 상황과 다음 행동만 가운데에 놓는다. 연결이 돌아오면 자동으로 다시 불러온다.
 */
export default function ProfileOfflineNotice({
  onRetry,
}: ProfileOfflineNoticeProps) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <WifiOff size={normalize(32)} color={'#6B7280'} strokeWidth={1.8} />
      <Text style={styles.title}>인터넷에 연결되어 있지 않아요</Text>
      <Text style={styles.description}>연결되면 자동으로 다시 불러와요.</Text>
      <TouchableOpacity
        style={styles.button}
        onPress={onRetry}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="다시 시도"
      >
        <Text style={styles.buttonText}>다시 시도</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(32),
    paddingBottom: normalize(64),
    backgroundColor: '#FFFFFF',
  },
  title: {
    marginTop: normalize(16),
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  description: {
    marginTop: normalize(8),
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    textAlign: 'center',
  },
  button: {
    marginTop: normalize(24),
    minWidth: normalize(140),
    height: normalize(48),
    paddingHorizontal: normalize(24),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1344FF',
  },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
