import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import axios from 'axios';
import { PreferredThemeVO, changePreferredThemes } from '../../../api/themes';
import ThemeSelector, {
  ThemeSelectorResult,
  CATEGORY_MAP,
} from '../../../components/common/ThemeSelector';
import PopupModal from '../../../components/common/PopupModal';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';
import { resolveApiUrl } from '../../../utils/apiUrl';
import { useQueryClient } from '@tanstack/react-query';
import { tokens } from '../../../theme/tokens';
import {
  USER_PROFILE_QUERY_KEY,
  UserProfile,
} from '../../../hooks/useUserProfile';
import { useSubmitLock } from '../../../hooks/useSubmitLock';

const CATEGORY_NAMES: Record<number, string> = {
  0: '관광지',
  1: '숙소',
  2: '식당',
};

const CATEGORY_STEP_MAP: Record<string, number> = {
  관광지: 0,
  숙소: 1,
  식당: 2,
};

type UpdateThemeModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  initialCategory?: '관광지' | '숙소' | '식당';
};

export default function UpdateThemeModal({
  visible,
  onClose,
  onConfirm,
  initialCategory,
}: UpdateThemeModalProps) {
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const [selectedThemes, setSelectedThemes] = useState<ThemeSelectorResult>({});
  const [isSelectorVisible, setSelectorVisible] = useState(true);
  const [loading, setLoading] = useState(true);
  const { isSubmitting: saving, runExclusive } = useSubmitLock();

  const fetchUserThemes = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setLoading(true);

        const cachedThemes = queryClient.getQueryData<UserProfile>(
          USER_PROFILE_QUERY_KEY,
        )?.preferredThemes;
        const themes: PreferredThemeVO[] =
          cachedThemes ??
          (await axios.get(resolveApiUrl('/api/user/profile'), { signal })).data
            .preferredThemes ??
          [];

        if (signal?.aborted) return;

        const grouped: ThemeSelectorResult = {};
        themes.forEach(t => {
          const categoryId = CATEGORY_MAP[t.category]?.id;
          if (categoryId === undefined) return;
          if (!grouped[categoryId]) {
            grouped[categoryId] = [];
          }
          grouped[categoryId].push(t);
        });
        setSelectedThemes(grouped);
      } catch (error) {
        if (signal?.aborted) return;
        console.error('Failed to fetch user themes:', error);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [queryClient],
  );

  useEffect(() => {
    const controller = new AbortController();
    if (visible) {
      setSelectorVisible(true);
      void fetchUserThemes(controller.signal);
    }
    return () => controller.abort();
  }, [visible, fetchUserThemes]);

  const handleSelectorComplete = (selections: ThemeSelectorResult) => {
    setSelectedThemes(selections);
    setSelectorVisible(false);
  };

  const handleSave = () =>
    runExclusive(async () => {
      try {
        const themeIdsByCategoryId: Record<number, number[]> = {};
        for (const catId of [0, 1, 2]) {
          themeIdsByCategoryId[catId] =
            selectedThemes[catId]?.map(t => t.preferredThemeId) || [];
        }
        await changePreferredThemes(themeIdsByCategoryId);

        await onConfirm();
      } catch (error) {
        console.error('Failed to save themes:', error);
        showAlert({ title: '오류', message: '선호 테마를 저장하지 못했어요.' });
      }
    });

  const groupedForDisplay = [0, 1, 2]
    .map(catId => ({
      catId,
      name: CATEGORY_NAMES[catId],
      themes: selectedThemes[catId] || [],
    }))
    .filter(g => g.themes.length > 0);

  return (
    <>
      <PopupModal
        visible={visible && (!isSelectorVisible || loading)}
        title="선호 테마 변경"
        onClose={onClose}
        footer={
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleSave}
            disabled={saving || loading}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="선호 테마 저장"
            accessibilityState={{ disabled: saving || loading }}
          >
            {saving ? (
              <Spinner color={tokens.colors.white} trackColor="transparent" />
            ) : (
              <Text style={styles.confirmText}>완료</Text>
            )}
          </TouchableOpacity>
        }
      >
        {loading ? (
          <View style={styles.loading}>
            <Spinner color={tokens.colors.primary} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {/* 마이페이지의 여행 취향 줄과 같은 표기를 쓴다.
                같은 값을 한 곳은 알약으로, 한 곳은 글로 적으면 따로 보인다. */}
            {groupedForDisplay.length > 0 ? (
              <View style={styles.listBox}>
                {groupedForDisplay.map(group => (
                  <View key={group.catId} style={styles.row}>
                    <Text style={styles.category}>{group.name}</Text>
                    <Text style={styles.themes}>
                      {group.themes
                        .map(theme => theme.preferredThemeName)
                        .join(', ')}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.empty}>아직 고른 테마가 없어요</Text>
            )}

            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setSelectorVisible(true)}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <Text style={styles.selectButtonText}>
                {groupedForDisplay.length > 0 ? '다시 고르기' : '테마 고르기'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </PopupModal>

      <ThemeSelector
        visible={visible && isSelectorVisible && !loading}
        onClose={onClose}
        onComplete={handleSelectorComplete}
        initialSelections={selectedThemes}
        initialStep={
          initialCategory ? CATEGORY_STEP_MAP[initialCategory] ?? 0 : 0
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
    gap: normalize(10),
  },
  loading: {
    paddingVertical: normalize(48),
    alignItems: 'center',
  },
  listBox: {
    paddingVertical: normalize(6),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(16),
    backgroundColor: '#F8F9FA',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(12),
    paddingVertical: normalize(12),
  },
  category: {
    width: normalize(52),
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
  },
  themes: {
    flex: 1,
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  empty: {
    paddingVertical: normalize(36),
    textAlign: 'center',
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.medium,
    color: '#6B7280',
  },
  selectButton: {
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectButtonText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  confirmButton: {
    height: normalize(52),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontSize: normalize(17),
    fontFamily: tokens.fontFamily.bold,
    letterSpacing: -0.3,
    color: tokens.colors.white,
  },
});
