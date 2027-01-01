import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Touch from '../ui/Touch';
import Animated from 'react-native-reanimated';
import { useDialogMotion } from '../../hooks/useDialogMotion';
import { useModalRootStyle } from '../../hooks/useModalRootStyle';
import { keepWords } from '../../utils/keepWords';
import { sf, sp } from '../../utils/normalize';

/**
 * 새 버전이 나와 업데이트 전에는 앱을 쓸 수 없을 때 앱 전체를 덮는 안내.
 *
 * 닫을 방법을 두지 않는다. 뒤로 가기도 막는다(onRequestClose를 비운다).
 */
export default function ForceUpdateModal({
  visible,
  onUpdate,
}: {
  visible: boolean;
  onUpdate: () => void;
}) {
  const { mounted, backdropStyle, cardStyle } = useDialogMotion(visible);
  const rootStyle = useModalRootStyle();

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => undefined}
    >
      <View style={[styles.container, rootStyle]}>
        <Animated.View style={[styles.backdrop, backdropStyle]} />
        <Animated.View style={[styles.card, cardStyle]}>
          <Text style={styles.title}>새 버전으로 업데이트해 주세요</Text>
          <Text
            style={styles.message}
            accessibilityLabel="더 안정적이고 새로워진 버전이 나왔어요. 업데이트한 뒤에 계속 쓸 수 있어요."
          >
            {keepWords(
              '더 안정적이고 새로워진 버전이 나왔어요. 업데이트한 뒤에 계속 쓸 수 있어요.',
            )}
          </Text>
          <Touch
            big
            style={styles.button}
            onPress={onUpdate}
            accessibilityRole="button"
            accessibilityLabel="업데이트"
          >
            <Text style={styles.buttonText}>업데이트</Text>
          </Touch>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // 닫을 수 없는 창이라 어둡게 덮은 바탕 위에 카드 하나만 둔다.
  container: {
    flex: 1,
    paddingHorizontal: sf(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 15, 20, 0.28)',
  },
  // 폭·여백·제목은 확인창(AlertContext)과 같게 맞춘다.
  card: {
    width: '100%',
    maxWidth: sf(420),
    paddingTop: sf(24),
    paddingHorizontal: sf(16),
    paddingBottom: sf(16),
    borderRadius: sf(20),
    backgroundColor: '#FFFFFF',
    shadowColor: '#1A1A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    fontSize: sp(18),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    letterSpacing: -0.4,
    lineHeight: sp(26),
  },
  message: {
    marginTop: sf(6),
    fontSize: sp(15),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    lineHeight: sp(23),
  },
  button: {
    marginTop: sf(24),
    height: sf(56),
    borderRadius: sf(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: sp(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
