import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Spinner } from '../../../../components/common/LoadingSpinner';
import PopupModal from '../../../../components/common/PopupModal';
import { SegmentedTabs } from '../../../../components/ui';
import { Bone, Skeleton } from '../../../../components/ui/Skeleton';
import Toast from 'react-native-toast-message';
import Check from 'lucide-react-native/dist/esm/icons/check';
import Pencil from 'lucide-react-native/dist/esm/icons/pencil';
import {
  CHECKLIST_CONTENT_MAX_LENGTH,
  ChecklistItem,
  ChecklistScope,
} from '../../../../api/checklist';
import {
  getChecklistErrorMessage,
  useCreateChecklistItem,
  useDeleteChecklistItem,
  useEditChecklistItemContent,
  usePlanChecklists,
  useReorderChecklistItems,
  useToggleChecklistItem,
} from '../../hooks/useChecklistQueries';
import ChecklistDragList from './ChecklistDragList';
import { normalize } from '../../../../utils/normalize';
import { useAlert } from '../../../../contexts/AlertContext';
import {
  styles,
  CHECKLIST_SHEET_HEIGHT,
  COLORS,
} from './ChecklistSheet.styles';

const SCOPE_TABS: {
  scope: ChecklistScope;
  label: string;
  placeholder: string;
  emptyHint: string;
}[] = [
  {
    scope: 'shared',
    label: '공동',
    placeholder: '함께 준비할 것',
    emptyHint: '위 칸에 적으면 여행 멤버 모두에게 보여요.',
  },
  {
    scope: 'personal',
    label: '개인',
    placeholder: '나만 볼 준비물',
    emptyHint: '위 칸에 적으면 나만 볼 수 있어요.',
  },
];

const SKELETON_WIDTHS = ['56%', '68%', '48%', '60%'] as const;

interface ChecklistSheetProps {
  visible: boolean;
  onClose: () => void;
  planId: string | null | undefined;
  /** 끄면 체크와 추가만 된다. 순서·수정·삭제는 편집 화면에서 한다. */
  canManage?: boolean;
}

export default function ChecklistSheet({
  visible,
  onClose,
  planId,
  canManage = true,
}: ChecklistSheetProps) {
  const [scope, setScope] = useState<ChecklistScope>('shared');
  const [draft, setDraft] = useState('');
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isDraftFocused, setIsDraftFocused] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!visible) {
      setEditingItemId(null);
      setEditingText('');
    }
  }, [visible]);

  const { sharedItems, personalItems, counts, isLoading, isError, refetch } =
    usePlanChecklists(planId, visible);

  const createItem = useCreateChecklistItem(planId, scope);
  const editContent = useEditChecklistItemContent(planId, scope);
  const toggleItem = useToggleChecklistItem(planId, scope);
  const deleteItem = useDeleteChecklistItem(planId, scope);
  const reorderItems = useReorderChecklistItems(planId, scope);

  const items = scope === 'shared' ? sharedItems : personalItems;

  const isMutating =
    createItem.isPending ||
    editContent.isPending ||
    toggleItem.isPending ||
    deleteItem.isPending ||
    reorderItems.isPending;

  const { showAlert } = useAlert();

  const showError = useCallback((error: unknown) => {
    Toast.show({
      type: 'error',
      text1: '체크리스트를 저장하지 못했어요',
      text2: getChecklistErrorMessage(error),
      position: 'top',
    });
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingItemId(null);
    setEditingText('');
  }, []);

  const startEditing = useCallback((item: ChecklistItem) => {
    setEditingItemId(item.itemId);
    setEditingText(item.content);
  }, []);

  const handleChangeScope = useCallback(
    (next: ChecklistScope) => {
      cancelEditing();
      setScope(next);
    },
    [cancelEditing],
  );

  const handleAdd = useCallback(() => {
    const content = draft.trim();
    if (!content || createItem.isPending) {
      return;
    }

    createItem.mutate(content, {
      onSuccess: () => setDraft(''),
      onError: showError,
    });
  }, [createItem, draft, showError]);

  const handleToggle = useCallback(
    (item: ChecklistItem) => {
      toggleItem.mutate(
        { itemId: item.itemId, isChecked: !item.isChecked },
        { onError: showError },
      );
    },
    [showError, toggleItem],
  );

  const handleSubmitEdit = useCallback(() => {
    if (editingItemId == null) {
      return;
    }

    const content = editingText.trim();
    if (!content) {
      cancelEditing();
      return;
    }

    editContent.mutate(
      { itemId: editingItemId, content },
      { onSuccess: cancelEditing, onError: showError },
    );
  }, [cancelEditing, editContent, editingItemId, editingText, showError]);

  const handleDelete = useCallback(
    (itemId: number, content: string) => {
      showAlert({
        title: '항목을 삭제할까요?',
        message: `'${content}' 항목이 목록에서 사라져요.`,
        buttons: [
          { text: '취소', style: 'cancel' },
          {
            text: '삭제',
            style: 'destructive',
            onPress: () => {
              if (editingItemId === itemId) {
                cancelEditing();
              }
              deleteItem.mutate(itemId, { onError: showError });
            },
          },
        ],
      });
    },
    [cancelEditing, deleteItem, editingItemId, showAlert, showError],
  );

  const handleReorder = useCallback(
    (itemIds: number[]) => {
      if (isMutating) return;
      reorderItems.mutate(itemIds, { onError: showError });
    },
    [isMutating, reorderItems, showError],
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    refetch()
      .then(results => {
        const failed = results.find(
          result => result.isError && result.data,
        );
        if (!failed) return;
        Toast.show({
          type: 'error',
          text1: '체크리스트를 불러오지 못했어요',
          text2: getChecklistErrorMessage(failed.error),
          position: 'top',
        });
      })
      .catch(() => undefined)
      .finally(() => setIsRefreshing(false));
  }, [refetch]);

  const canSubmitDraft = draft.trim().length > 0 && !createItem.isPending;
  const canSubmitEdit = editingText.trim().length > 0 && !editContent.isPending;
  const currentTab = SCOPE_TABS.find(tab => tab.scope === scope)!;

  const body = useMemo(() => {
    if (isLoading) {
      return (
        <Skeleton label="체크리스트를 불러오는 중">
          {SKELETON_WIDTHS.map(width => (
            <View
              key={width}
              style={[
                styles.skeletonRow,
                !canManage && styles.skeletonRowSimple,
              ]}
            >
              <Bone width={22} height={22} />
              <Bone width={width} height={15} />
            </View>
          ))}
        </Skeleton>
      );
    }

    if (items.length === 0) {
      return (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>아직 준비물이 없어요</Text>
          <Text style={styles.stateText}>{currentTab.emptyHint}</Text>
        </View>
      );
    }

    return (
      <ChecklistDragList
        key={scope}
        items={items}
        disabled={isMutating || editingItemId !== null || !visible}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
        onReorder={handleReorder}
        revealId={editingItemId}
        renderItem={(item, handle, active) => {
          const isLast = items[items.length - 1]?.itemId === item.itemId;
          const divider = !isLast && <View style={styles.divider} />;

          if (editingItemId === item.itemId) {
            return (
              <View style={styles.editBlock}>
                <View style={styles.editInputRow}>
                  <TextInput
                    style={[styles.input, styles.inputFocused]}
                    value={editingText}
                    onChangeText={setEditingText}
                    onSubmitEditing={handleSubmitEdit}
                    accessibilityLabel="준비 내용 수정"
                    maxLength={CHECKLIST_CONTENT_MAX_LENGTH}
                    returnKeyType="done"
                    autoFocus
                  />
                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      !canSubmitEdit && styles.submitButtonDisabled,
                    ]}
                    onPress={handleSubmitEdit}
                    disabled={!canSubmitEdit}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="수정 저장"
                    accessibilityState={{ disabled: !canSubmitEdit }}
                  >
                    <Text
                      style={[
                        styles.submitLabel,
                        !canSubmitEdit && styles.submitLabelDisabled,
                      ]}
                    >
                      저장
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={styles.editAction}
                    onPress={() => handleDelete(item.itemId, item.content)}
                    disabled={isMutating}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.content} 삭제`}
                    accessibilityState={{ disabled: isMutating }}
                  >
                    <Text
                      style={[styles.editActionLabel, styles.editDeleteLabel]}
                    >
                      삭제
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.editAction}
                    onPress={cancelEditing}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="수정 취소"
                  >
                    <Text style={styles.editActionLabel}>취소</Text>
                  </TouchableOpacity>
                </View>
                {divider}
              </View>
            );
          }

          return (
            <View
              style={[
                styles.itemRow,
                !canManage && styles.itemRowSimple,
                active && styles.itemRowActive,
              ]}
            >
              {canManage && handle}
              <TouchableOpacity
                style={[
                  styles.itemToggle,
                  canManage && styles.itemToggleAfterHandle,
                ]}
                onPress={() => handleToggle(item)}
                disabled={isMutating}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityLabel={item.content}
                accessibilityState={{
                  disabled: isMutating,
                  checked: item.isChecked,
                }}
              >
                <View
                  style={[
                    styles.checkbox,
                    item.isChecked && styles.checkboxChecked,
                  ]}
                >
                  {item.isChecked && (
                    <Check
                      size={normalize(15)}
                      color={COLORS.white}
                      strokeWidth={3}
                    />
                  )}
                </View>
                <Text
                  style={[
                    styles.itemText,
                    item.isChecked && styles.itemTextChecked,
                  ]}
                >
                  {item.content}
                </Text>
              </TouchableOpacity>
              {canManage && (
                <TouchableOpacity
                  style={styles.itemAction}
                  onPress={() => startEditing(item)}
                  disabled={isMutating}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.content} 수정`}
                  accessibilityState={{ disabled: isMutating }}
                >
                  <Pencil
                    size={normalize(18)}
                    color={COLORS.textMuted}
                    strokeWidth={1.8}
                  />
                </TouchableOpacity>
              )}
              {divider}
            </View>
          );
        }}
      />
    );
  }, [
    canManage,
    canSubmitEdit,
    cancelEditing,
    currentTab.emptyHint,
    editingItemId,
    editingText,
    startEditing,
    handleDelete,
    handleReorder,
    scope,
    visible,
    handleRefresh,
    handleSubmitEdit,
    handleToggle,
    isRefreshing,
    isLoading,
    isMutating,
    items,
  ]);

  return (
    <PopupModal
      visible={visible}
      onClose={onClose}
      accessibilityLabel="체크리스트"
      compactHeader
      size="fixed"
      fixedHeight={CHECKLIST_SHEET_HEIGHT}
      footer={null}
    >
      {isError ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>체크리스트를 불러오지 못했어요</Text>
          <Text style={styles.stateText}>
            인터넷 연결을 확인하고 다시 시도해 주세요.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              refetch().catch(() => undefined);
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Text style={styles.retryLabel}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <SegmentedTabs
            style={styles.tabs}
            size="large"
            items={SCOPE_TABS.map(tab => ({
              key: tab.scope,
              label: tab.label,
              meta: counts[tab.scope].total
                ? `${counts[tab.scope].done}/${counts[tab.scope].total}`
                : undefined,
            }))}
            selectedKey={scope}
            onSelect={key => handleChangeScope(key as ChecklistScope)}
          />

          {/* 아래에 두면 키보드에 가려 입력하는 글자가 보이지 않아 목록 위로 올린다. */}
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, isDraftFocused && styles.inputFocused]}
              value={draft}
              onChangeText={setDraft}
              onFocus={() => setIsDraftFocused(true)}
              onBlur={() => setIsDraftFocused(false)}
              onSubmitEditing={handleAdd}
              // 완료를 눌러도 키보드를 닫지 않아 연달아 담을 수 있게 한다.
              submitBehavior="submit"
              accessibilityLabel={`${currentTab.label} 항목 추가`}
              placeholder={currentTab.placeholder}
              placeholderTextColor={COLORS.textMuted}
              maxLength={CHECKLIST_CONTENT_MAX_LENGTH}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={[
                styles.submitButton,
                !canSubmitDraft && styles.submitButtonDisabled,
              ]}
              onPress={handleAdd}
              disabled={!canSubmitDraft}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="항목 추가"
              accessibilityState={{ disabled: !canSubmitDraft }}
            >
              {createItem.isPending ? (
                <Spinner color={COLORS.primary} trackColor="transparent" />
              ) : (
                <Text
                  style={[
                    styles.submitLabel,
                    !canSubmitDraft && styles.submitLabelDisabled,
                  ]}
                >
                  추가
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {body}
        </>
      )}
    </PopupModal>
  );
}
