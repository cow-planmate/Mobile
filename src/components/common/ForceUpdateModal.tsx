import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { sf, sp } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';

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
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => undefined}
    >
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>새 버전으로 업데이트해 주세요</Text>
          <Text style={styles.message}>
            더 안정적이고 새로워진 버전이 나왔어요. 업데이트한 뒤에 계속 쓸 수
            있어요.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={onUpdate}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="업데이트"
          >
            <Text style={styles.buttonText}>업데이트</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // 닫을 수 없는 창이라 어둡게 덮은 바탕 위에 카드 하나만 둔다.
  container: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.32)',
    paddingHorizontal: sf(28),
    justifyContent: 'center',
  },
  card: {
    paddingTop: sf(26),
    paddingHorizontal: sf(20),
    paddingBottom: sf(18),
    borderRadius: sf(20),
    backgroundColor: tokens.colors.white,
    shadowColor: tokens.colors.text,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  title: {
    fontSize: sp(20),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    letterSpacing: -0.5,
    lineHeight: sp(27),
  },
  message: {
    marginTop: sf(8),
    fontSize: sp(15),
    fontFamily: tokens.fontFamily.regular,
    color: '#4B5563',
    lineHeight: sp(24),
  },
  button: {
    marginTop: sf(22),
    height: sf(52),
    borderRadius: sf(12),
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: sp(17),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
});
