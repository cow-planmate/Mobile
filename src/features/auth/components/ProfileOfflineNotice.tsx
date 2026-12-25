import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '../../../components/ui';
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
      <EmptyState
        plain
        title="인터넷에 연결되어 있지 않아요"
        description="연결되면 자동으로 다시 불러와요."
        actionLabel="다시 시도"
        onAction={onRetry}
        actionTone="surface"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: normalize(56),
    backgroundColor: '#F1F3F5',
  },
});
