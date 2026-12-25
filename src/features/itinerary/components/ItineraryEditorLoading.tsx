import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/dist/esm/icons/chevron-left';
import { Bone, EmptyState } from '../../../components/ui';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { NETWORK_ERROR_MESSAGE } from '../../../utils/errorHandler';
import { normalize } from '../../../utils/normalize';
import ItineraryEditorSkeleton from './ItineraryEditorSkeleton';

interface ItineraryEditorLoadingProps {
  failed: boolean;
  onRetry: () => void;
  onBack: () => void;
}

/** 이미 있는 일정을 편집하려고 여는 동안, 또는 열지 못했을 때 화면을 채운다. */
export default function ItineraryEditorLoading({
  failed,
  onRetry,
  onBack,
}: ItineraryEditorLoadingProps) {
  const screenInsets = useScreenInsets();
  return (
    <View style={[styles.container, screenInsets]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
        >
          <ChevronLeft size={24} color="#1A1A1A" />
        </TouchableOpacity>
        {!failed && <Bone width={88} height={20} />}
      </View>
      {failed ? (
        <EmptyState
          plain
          title="일정을 불러오지 못했어요"
          description={NETWORK_ERROR_MESSAGE}
          actionLabel="다시 시도"
          onAction={onRetry}
          style={styles.failure}
        />
      ) : (
        <ItineraryEditorSkeleton />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: normalize(44),
    paddingLeft: normalize(4),
  },
  backButton: {
    width: normalize(40),
    height: normalize(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  failure: {
    flex: 1,
    paddingBottom: normalize(44),
  },
});
