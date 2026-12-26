import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Spinner } from './LoadingSpinner';
import Check from 'lucide-react-native/dist/esm/icons/check';
import { PreferredThemeVO, getPreferredThemes } from '../../api/themes';
import PopupModal from './PopupModal';
import EdgeScrollView from '../ui/EdgeScrollView';
import EmptyState from '../ui/EmptyState';
import { normalize } from '../../utils/normalize';
import { useAlert } from '../../contexts/AlertContext';

const MAX_PER_CATEGORY = 5;

export const CATEGORY_MAP: Record<
  PreferredThemeVO['category'],
  { id: number; name: string }
> = {
  ATTRACTION: { id: 0, name: '관광지' },
  ACCOMMODATION: { id: 1, name: '숙소' },
  RESTAURANT: { id: 2, name: '식당' },
};

export interface ThemeSelectorResult {
  [categoryId: number]: PreferredThemeVO[];
}

interface ThemeSelectorProps {
  visible: boolean;
  onClose: () => void;
  onComplete: (selections: ThemeSelectorResult) => void;
  initialSelections?: ThemeSelectorResult;
  /** 이 갈래 하나만 고친다. 단계 없이 고르고 바로 저장한다. */
  singleCategoryId?: number;
  /** 고른 값을 아직 불러오는 중이면 켠다. 끝날 때까지 스피너를 보여 준다. */
  pending?: boolean;
  /** 저장하는 중. 버튼에 스피너를 보여 주고 다시 누르지 못하게 한다. */
  saving?: boolean;
}

/**
 * 취향 키워드를 갈래마다 한 단계씩 고르는 팝업.
 *
 * 가입 직후(AppNavigator)에는 세 갈래를 차례로 고르고, 마이페이지에서는
 * 누른 갈래 하나만(singleCategoryId) 고쳐 바로 저장한다.
 */
export default function ThemeSelector({
  visible,
  onClose,
  onComplete,
  initialSelections,
  singleCategoryId,
  pending = false,
  saving = false,
}: ThemeSelectorProps) {
  const { showAlert } = useAlert();
  const single = singleCategoryId !== undefined;
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>(
    [],
  );
  const [themesByCategory, setThemesByCategory] = useState<
    PreferredThemeVO[][]
  >([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>[]>([]);

  const fetchThemes = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setLoading(true);
        setLoadFailed(false);
        const response = await getPreferredThemes(signal);
        if (signal?.aborted) return;
        const themes = response.preferredThemes;

        const categoryMap = new Map<
          number,
          { name: string; themes: PreferredThemeVO[] }
        >();

        themes.forEach(theme => {
          const catInfo = CATEGORY_MAP[theme.category] || {
            id: 99,
            name: '기타',
          };
          const catId = catInfo.id;
          if (!categoryMap.has(catId)) {
            categoryMap.set(catId, {
              name: catInfo.name,
              themes: [],
            });
          }
          categoryMap.get(catId)!.themes.push(theme);
        });

        const sortedKeys = Array.from(categoryMap.keys()).sort((a, b) => a - b);
        const cats = sortedKeys.map(k => ({
          id: k,
          name: categoryMap.get(k)!.name,
        }));
        const grouped = sortedKeys.map(k => categoryMap.get(k)!.themes);

        setCategories(cats);
        setThemesByCategory(grouped);

        const initSets = sortedKeys.map(catId => {
          if (initialSelections && initialSelections[catId]) {
            return new Set(
              initialSelections[catId].map(t => t.preferredThemeId),
            );
          }
          return new Set<number>();
        });
        setSelectedIds(initSets);
        setCurrentStep(
          singleCategoryId === undefined
            ? 0
            : Math.max(0, sortedKeys.indexOf(singleCategoryId)),
        );
      } catch (error) {
        if (signal?.aborted) return;
        console.error('Failed to fetch themes:', error);
        setLoadFailed(true);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [initialSelections, singleCategoryId],
  );

  useEffect(() => {
    const controller = new AbortController();
    if (visible && !pending) {
      void fetchThemes(controller.signal);
    }
    return () => controller.abort();
  }, [visible, pending, fetchThemes]);

  const handleToggle = (themeId: number) => {
    setSelectedIds(prev => {
      const updated = prev.map(set => new Set(set));
      const currentSet = updated[currentStep];

      if (currentSet.has(themeId)) {
        currentSet.delete(themeId);
      } else {
        if (currentSet.size >= MAX_PER_CATEGORY) {
          showAlert({
            title: `최대 ${MAX_PER_CATEGORY}개까지 고를 수 있어요`,
            message: '다른 것을 고르려면 고른 것을 먼저 빼 주세요.',
          });
          return prev;
        }
        currentSet.add(themeId);
      }
      return updated;
    });
  };

  const buildResult = (sets: Set<number>[]): ThemeSelectorResult => {
    const result: ThemeSelectorResult = {};
    categories.forEach((cat, idx) => {
      result[cat.id] = themesByCategory[idx].filter(t =>
        sets[idx].has(t.preferredThemeId),
      );
    });
    return result;
  };

  const handleNext = () => {
    if (!single && currentStep < categories.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete(buildResult(selectedIds));
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentThemes = themesByCategory[currentStep] || [];
  const currentSelected = selectedIds[currentStep] || new Set();
  const categoryName = categories[currentStep]?.name || '';
  const isLoading = loading || pending;
  const isBlocked = isLoading || loadFailed;
  const isLastStep = currentStep === categories.length - 1;

  // 마이페이지에서 한 갈래만 고칠 때, 바꾼 것이 있으면 닫기 전에 묻는다.
  const handleClose = () => {
    if (saving) return;
    const saved = (
      initialSelections?.[categories[currentStep]?.id ?? -1] ?? []
    ).map(theme => theme.preferredThemeId);
    const changed =
      saved.length !== currentSelected.size ||
      saved.some(id => !currentSelected.has(id));
    if (!single || isBlocked || !changed) {
      onClose();
      return;
    }
    showAlert({
      title: '저장하지 않고 닫을까요?',
      message: '바꾼 취향은 저장되지 않아요.',
      buttons: [
        { text: '계속 고르기', style: 'cancel' },
        { text: '닫기', style: 'destructive', onPress: onClose },
      ],
    });
  };

  const nextLabel = single
    ? '선호 테마 저장'
    : isLastStep
    ? '선택 완료'
    : '다음 갈래로';

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel={
        single && categoryName
          ? `좋아하는 ${categoryName} 키워드`
          : '취향 고르기'
      }
      compactHeader
      leading={
        single || isBlocked ? undefined : (
          <Text style={styles.step}>
            {currentStep + 1} / {categories.length}
          </Text>
        )
      }
      onClose={handleClose}
      footerDivider
      footer={
        <View style={styles.footer}>
          {!single && (
            <>
              {/* 고르지 않고 넘어가는 길은 눈에 띄되 손이 먼저 가지는 않게 글자만 둔다. */}
              <TouchableOpacity
                style={styles.skipButton}
                onPress={handleNext}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel="이 갈래 건너뛰기"
                accessibilityState={{ disabled: isLoading }}
              >
                <Text style={styles.skipButtonText}>건너뛰기</Text>
              </TouchableOpacity>
              {currentStep > 0 && (
                <TouchableOpacity
                  style={styles.prevButton}
                  onPress={handlePrev}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="이전 갈래로"
                >
                  <Text style={styles.prevButtonText}>이전</Text>
                </TouchableOpacity>
              )}
            </>
          )}
          <TouchableOpacity
            style={[styles.nextButton, isBlocked && styles.nextButtonOff]}
            onPress={handleNext}
            disabled={isBlocked || saving}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={nextLabel}
            accessibilityState={{ disabled: isBlocked || saving, busy: saving }}
          >
            {saving ? (
              <Spinner color={'#FFFFFF'} trackColor="transparent" />
            ) : (
              <Text
                style={[styles.nextButtonText, isBlocked && styles.nextTextOff]}
              >
                {single ? '저장' : isLastStep ? '완료' : '다음'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      {isLoading ? (
        <View style={styles.loading}>
          <Spinner color={'#1344FF'} />
        </View>
      ) : loadFailed ? (
        <EmptyState
          plain
          title="키워드를 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          actionLabel="다시 시도"
          onAction={() => void fetchThemes()}
          style={styles.loadFailed}
        />
      ) : (
        <View style={[styles.body, !single && styles.bodyStep]}>
          <View style={styles.meta}>
            <Text style={styles.metaTitle}>좋아하는 {categoryName}</Text>
            <Text
              style={[
                styles.metaCount,
                currentSelected.size > 0 && styles.metaCountOn,
              ]}
            >
              {currentSelected.size}/{MAX_PER_CATEGORY} 선택됨
            </Text>
          </View>

          <EdgeScrollView
            hideBottomEdge
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.grid}
          >
            {currentThemes.map(theme => {
              const isSelected = currentSelected.has(theme.preferredThemeId);
              return (
                <TouchableOpacity
                  key={theme.preferredThemeId}
                  style={[styles.chip, isSelected && styles.chipOn]}
                  onPress={() => handleToggle(theme.preferredThemeId)}
                  disabled={saving}
                  activeOpacity={0.8}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={theme.preferredThemeName}
                >
                  {isSelected && (
                    <Check
                      size={normalize(15)}
                      color="#FFFFFF"
                      strokeWidth={2.6}
                    />
                  )}
                  <Text
                    style={[styles.chipText, isSelected && styles.chipTextOn]}
                  >
                    {theme.preferredThemeName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </EdgeScrollView>
        </View>
      )}
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  step: {
    marginLeft: normalize(-4),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  body: {
    flexShrink: 1,
    paddingHorizontal: normalize(16),
  },
  // 갈래마다 키워드 수가 달라도 단계를 넘길 때 창이 출렁이지 않게 한다.
  bodyStep: { minHeight: normalize(216) },
  loading: {
    height: normalize(204),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadFailed: {
    height: normalize(216),
  },
  meta: {
    height: normalize(24),
    marginBottom: normalize(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaTitle: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  metaCount: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Bold',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  metaCountOn: { color: '#1344FF' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: normalize(8),
    paddingBottom: normalize(20),
  },
  chip: {
    height: normalize(44),
    paddingHorizontal: normalize(16),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    borderRadius: normalize(22),
    backgroundColor: '#F1F3F5',
  },
  chipOn: {
    backgroundColor: '#1A1A1A',
  },
  chipText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  chipTextOn: {
    color: '#FFFFFF',
    fontFamily: 'Pretendard-Bold',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
  },
  skipButton: {
    height: normalize(56),
    justifyContent: 'center',
    paddingHorizontal: normalize(8),
  },
  skipButtonText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
  prevButton: {
    height: normalize(56),
    paddingHorizontal: normalize(18),
    borderRadius: normalize(16),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  nextButton: {
    flex: 1,
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonOff: {
    backgroundColor: '#E5E7EB',
  },
  nextTextOff: {
    color: '#4B5563',
  },
  nextButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
