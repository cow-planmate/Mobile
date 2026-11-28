import React from 'react';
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
import BrandSplash from '../components/common/BrandSplash';
import SplashReveal from '../components/common/SplashReveal';
import { useSplashReveal } from '../components/common/useSplashReveal';
import { useSplashGate } from '../hooks/useSplashGate';

export default function AppNavigator() {
  useAuthTransitions();
  const profileSheetVisible = useProfileLoginSheetStore(state => state.visible);
  const closeProfileSheet = useProfileLoginSheetStore(state => state.close);
  const user = useAuthStore((state) => state.user);
  const isInitializing = useAuthStore((state) => state.isInitializing);
  const { visible: splashVisible } = useSplashGate(isInitializing);
  const { progress, mainProgress, splashMounted } = useSplashReveal(splashVisible);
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

  return (
    <ErrorBoundary>
      {/* 로그인 정보를 읽기 전에는 비회원 화면이 번쩍이지 않도록 메인을 그리지 않는다. */}
      {!isInitializing && (
        <SplashReveal progress={mainProgress} rasterize={splashMounted}>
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
        </SplashReveal>
      )}
      <BrandSplash progress={progress} mounted={splashMounted} blocking={splashVisible} />
    </ErrorBoundary>
  );
}
