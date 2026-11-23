import React from 'react';
import { View, StyleSheet } from 'react-native';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../store/useAuthStore';
import { savePreferredThemes, PreferredThemeVO } from '../api/themes';
import ThemeSelector, { ThemeSelectorResult } from '../components/common/ThemeSelector';
import AppStack from './AppStack';
import LoginPromptSheet from '../components/modals/LoginPromptSheet';
import { ProfileLoginSheet } from '../features/auth';
import { useProfileLoginSheetStore } from '../store/useProfileLoginSheetStore';
import ErrorBoundary from '../components/common/ErrorBoundary';
import { useAuthTransitions } from './useAuthTransitions';

export default function AppNavigator() {
  useAuthTransitions();
  const profileSheetVisible = useProfileLoginSheetStore(state => state.visible);
  const closeProfileSheet = useProfileLoginSheetStore(state => state.close);
  const user = useAuthStore((state) => state.user);
  const isInitializing = useAuthStore((state) => state.isInitializing);
  const needsThemeSelection = useAuthStore((state) => state.needsThemeSelection);
  const setNeedsThemeSelection = useAuthStore((state) => state.setNeedsThemeSelection);

  const handleThemeComplete = async (selections: ThemeSelectorResult) => {
    try {
      const allThemeIds: number[] = [];
      Object.values(selections).forEach(themes => {
        themes.forEach((t: PreferredThemeVO) => allThemeIds.push(t.preferredThemeId));
      });
      if (allThemeIds.length > 0) {
        await savePreferredThemes(allThemeIds);
      }
    } catch (error) {
      console.error('Failed to save preferred themes:', error);

      Toast.show({
        type: 'error',
        text1: '선호 테마를 저장하지 못했어요.',
        text2: '마이페이지에서 다시 설정할 수 있어요.',
        position: 'top',
        visibilityTime: 3500,
      });
    }
    setNeedsThemeSelection(false);
  };

  const handleThemeClose = () => {
    setNeedsThemeSelection(false);
  };

  // 안드로이드 시작 화면과 같은 흰 바탕만 잇는다. 로그인 정보를 읽는 아주 짧은 구간이라 표시는 두지 않는다.
  if (isInitializing) {
    return <View style={styles.splash} />;
  }

  return (
    <ErrorBoundary>
      <AppStack />
      <LoginPromptSheet />
      <ProfileLoginSheet
        visible={profileSheetVisible && !user}
        onClose={closeProfileSheet}
      />
      <ThemeSelector
        visible={needsThemeSelection && !!user}
        onClose={handleThemeClose}
        onComplete={handleThemeComplete}
      />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
