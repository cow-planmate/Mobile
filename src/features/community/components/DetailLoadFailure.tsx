import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EmptyState } from '../../../components/ui';
import type { ResourceLoadError } from '../../../utils/errorHandler';
import { normalize } from '../../../utils/normalize';

interface DetailLoadFailureProps {
  failure: ResourceLoadError;
  isFetching: boolean;
  onRetry: () => void;
  onBack: () => void;
}

/** 게시글·여행기를 열지 못했을 때 상단바 아래를 채우는 안내. */
export default function DetailLoadFailure({
  failure,
  isFetching,
  onRetry,
  onBack,
}: DetailLoadFailureProps) {
  if (!failure.canRetry) {
    return (
      <View style={styles.container}>
        <EmptyState
          plain
          title={failure.title}
          description={
            failure.isMissing ? '삭제되었거나 볼 수 없는 글이에요.' : undefined
          }
          actionLabel="목록으로 돌아가기"
          onAction={onBack}
        />
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <EmptyState
        plain
        title={failure.title}
        description={failure.description}
        actionLabel={isFetching ? '불러오는 중…' : '다시 시도'}
        actionDisabled={isFetching}
        onAction={onRetry}
      />
      <TouchableOpacity
        style={styles.backLink}
        onPress={onBack}
        activeOpacity={0.7}
        accessibilityRole="button"
      >
        <Text style={styles.backLinkText}>목록으로 돌아가기</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: normalize(56),
    backgroundColor: '#FFFFFF',
  },
  backLink: {
    alignSelf: 'center',
    height: normalize(44),
    paddingHorizontal: normalize(18),
    justifyContent: 'center',
  },
  backLinkText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
});
