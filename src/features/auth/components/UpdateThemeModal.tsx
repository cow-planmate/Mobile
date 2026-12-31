import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { PreferredThemeVO, changePreferredThemes } from '../../../api/themes';
import ThemeSelector, {
  ThemeSelectorResult,
  CATEGORY_MAP,
} from '../../../components/common/ThemeSelector';
import { useAlert } from '../../../contexts/AlertContext';
import { resolveApiUrl } from '../../../utils/apiUrl';
import { useQueryClient } from '@tanstack/react-query';
import {
  USER_PROFILE_QUERY_KEY,
  UserProfile,
} from '../../../hooks/useUserProfile';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { retryButtons } from '../../../utils/retryButtons';

const CATEGORY_IDS: Record<string, number> = {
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
  const [loading, setLoading] = useState(true);
  const { isSubmitting: saving, runExclusive } = useSubmitLock();
  const categoryId = initialCategory ? CATEGORY_IDS[initialCategory] : 0;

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
          const groupId = CATEGORY_MAP[t.category]?.id;
          if (groupId === undefined) return;
          if (!grouped[groupId]) {
            grouped[groupId] = [];
          }
          grouped[groupId].push(t);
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
      void fetchUserThemes(controller.signal);
    }
    return () => controller.abort();
  }, [visible, fetchUserThemes]);

  const handleSave = (selections: ThemeSelectorResult): Promise<void> =>
    runExclusive(async () => {
      try {
        // 서버는 보낸 갈래만 바꾼다. 고치지 않은 갈래는 보내지 않아 그대로 남긴다.
        await changePreferredThemes({
          [categoryId]: (selections[categoryId] ?? []).map(
            theme => theme.preferredThemeId,
          ),
        });

        await onConfirm();
      } catch (error) {
        console.error('Failed to save themes:', error);
        showAlert({
          title: '취향을 저장하지 못했어요',
          message: '잠시 후 다시 시도해 주세요.',
          buttons: retryButtons(() => void handleSave(selections)),
        });
      }
    });

  return (
    <ThemeSelector
      visible={visible}
      onClose={onClose}
      onComplete={handleSave}
      initialSelections={selectedThemes}
      singleCategoryId={categoryId}
      pending={loading}
      saving={saving}
    />
  );
}
