import React from 'react';
import { Modal, StatusBar, StyleSheet, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import X from 'lucide-react-native/dist/esm/icons/x';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { COLORS } from '../authTokens';
import { sf } from '../../../utils/normalize';

interface SnsLoginModalProps {
  /** 소셜 로그인 시작 주소. 없으면 창을 그리지 않는다. */
  url: string | null;
  onClose: () => void;
  onNavigationStateChange: (navState: { url: string }) => void;
  /** false를 돌려주면 그 주소를 열지 않는다. 결과 주소를 열기 전에 앱이 가로챌 때 쓴다. */
  onShouldStartLoadWithRequest?: (request: { url: string }) => boolean;
}

/** 소셜 로그인 페이지를 전체 화면 창으로 보여 준다. */
export default function SnsLoginModal({
  url,
  onClose,
  onNavigationStateChange,
  onShouldStartLoadWithRequest,
}: SnsLoginModalProps) {
  if (!url) return null;

  return (
    <Modal
      visible={true}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.surfaceRaised} />
        <View style={styles.header}>
          <Touch
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="소셜 로그인 취소"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <X size={24} color={COLORS.textSecondary} />
          </Touch>
        </View>
        <WebView
          source={{ uri: url }}
          style={styles.webView}
          onNavigationStateChange={onNavigationStateChange}
          onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loading}>
              <Spinner size="large" color={COLORS.primary} />
            </View>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surfaceRaised,
  },
  header: {
    height: sf(52),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: sf(8),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeButton: {
    width: sf(48),
    height: sf(48),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  webView: {
    flex: 1,
    width: '100%',
  },
});
