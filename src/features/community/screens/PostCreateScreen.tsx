import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Lightbulb from 'lucide-react-native/dist/esm/icons/lightbulb';
import { normalize } from '../../../utils/normalize';
import { getBackendErrorMessage } from '../../../utils/errorHandler';
import { useAlert } from '../../../contexts/AlertContext';
import { CommunityStackParamList } from '../../../navigation/types';
import {
  BOARDS,
  BOARD_TIPS,
  BoardKey,
  boardLabel,
  POST_TITLE_MAX_LENGTH,
} from '../constants/board';
import WritingDraftNotice from '../components/WritingDraftNotice';
import { useWritingDraft } from '../hooks/useWritingDraft';
import { useCreatePost, usePost, useUpdatePost } from '../hooks/queries';
import { buildPostPayload } from '../utils/postPayload';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import { useUnsavedChangesPrompt } from '../../../hooks/useUnsavedChangesPrompt';
import { styles, COLORS } from './PostCreateScreen.styles';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { Spinner } from '../../../components/common/LoadingSpinner';
import BackTopBar from '../../../components/common/BackTopBar';
import { retryButtons } from '../../../utils/retryButtons';

type CreateRoute = RouteProp<CommunityStackParamList, 'CommunityCreate'>;

export default function PostCreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<CreateRoute>();
  const { showAlert } = useAlert();

  // 없어진 갈래로 들어오면 자유게시판으로 되돌린다.
  const requested = route.params?.category;
  const [category, setCategory] = useState<BoardKey>(
    BOARDS.some(board => board.key === requested)
      ? (requested as BoardKey)
      : 'free',
  );
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const initialForm = useRef({ title: '', content: '', category });

  const isKeyboardVisible = useKeyboardVisible();

  const createPost = useCreatePost();
  const postId = route.params?.postId;
  const isEditMode = !!postId;
  const existingPost = usePost(postId);
  const updatePost = useUpdatePost(Number(postId ?? 0));

  const contentRef = useRef<TextInput>(null);
  const hydratedPostId = useRef<string | undefined>(undefined);
  useEffect(() => {
    const post = existingPost.data;
    if (!post || post.category === 'feed') return;
    if (hydratedPostId.current === postId) return;

    hydratedPostId.current = postId;
    initialForm.current = {
      title: post.title,
      content: post.contentText,
      category: post.category as BoardKey,
    };
    setCategory(post.category as BoardKey);
    setTitle(post.title);
    setContent(post.contentText);
  }, [existingPost.data, postId]);

  const { isSubmitting, runExclusive } = useSubmitLock();

  const { restoredAt, endDraft, forgetRestored } = useWritingDraft({
    kind: 'post',
    enabled: !isEditMode,
    draft: title.trim() || content.trim() ? { category, title, content } : null,
    onRestore: saved => {
      setCategory(saved.category);
      setTitle(saved.title);
      setContent(saved.content);
    },
  });

  const handleStartNew = () => {
    forgetRestored();
    setCategory(initialForm.current.category);
    setTitle('');
    setContent('');
  };

  const { allowLeave } = useUnsavedChangesPrompt({
    hasUnsavedChanges:
      title !== initialForm.current.title ||
      content !== initialForm.current.content ||
      category !== initialForm.current.category,
    onLeave: endDraft,
  });

  const canSubmit =
    title.trim().length > 0 &&
    content.trim().length > 0 &&
    (!isEditMode ||
      (!!existingPost.data && existingPost.data.category !== 'feed')) &&
    !createPost.isPending &&
    !updatePost.isPending &&
    !isSubmitting;

  const handleSubmit = () =>
    runExclusive(async () => {
      if (!canSubmit) return;

      const payload = buildPostPayload({
        category,
        title,
        content,
      });

      try {
        const created = isEditMode
          ? await updatePost.mutateAsync(payload)
          : await createPost.mutateAsync(payload);

        allowLeave();
        // 수정은 상세 화면에서 진입하므로 되돌아가면 된다. replace 하면
        // 같은 글 상세가 스택에 두 번 쌓여 뒤로가기가 한 번 헛돈다.
        if (isEditMode || created?.id == null) {
          navigation.goBack();
        } else {
          navigation.replace('CommunityDetail', { postId: String(created.id) });
        }
      } catch (error) {
        showAlert({
          title: isEditMode
            ? '게시글을 수정하지 못했어요'
            : '게시글을 등록하지 못했어요',
          message: getBackendErrorMessage(error),
          buttons: retryButtons(() => void handleSubmit()),
        });
      }
    });

  const isPending = createPost.isPending || updatePost.isPending;
  const hasTitle = title.trim().length > 0;
  const hasContent = content.trim().length > 0;
  const isLoadingPost = isEditMode && !existingPost.data;
  // 버튼이 왜 눌리지 않는지 바로 위에 적는다.
  const missingHint =
    isLoadingPost || (hasTitle && hasContent)
      ? null
      : !hasTitle && !hasContent
      ? '제목과 내용을 적어 주세요'
      : !hasTitle
      ? '제목을 적어 주세요'
      : '내용을 적어 주세요';

  const handleBack = () => navigation.goBack();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />

      <BackTopBar
        title={isEditMode ? '게시글 수정' : '글쓰기'}
        onBack={handleBack}
        safeTop
      />

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        {restoredAt !== null && (
          <WritingDraftNotice
            kind="post"
            savedAt={restoredAt}
            disabled={isSubmitting}
            onStartNew={handleStartNew}
          />
        )}
        <View style={styles.card}>
          <Text style={[styles.fieldLabel, styles.fieldLabelFirst]}>
            게시판
          </Text>
          <View style={styles.boardTabs} accessibilityRole="tablist">
            {BOARDS.map(board => {
              const isActive = category === board.key;
              return (
                <Touch
                  key={board.key}
                  style={[styles.boardTab, isActive && styles.boardTabActive]}
                  onPress={() => {
                    if (!isEditMode) setCategory(board.key);
                  }}
                  disabled={isEditMode}
                  accessibilityRole="tab"
                  accessibilityState={{
                    selected: isActive,
                    disabled: isEditMode,
                  }}
                >
                  <Text
                    style={[
                      styles.boardTabText,
                      isActive && styles.boardTabTextActive,
                    ]}
                  >
                    {board.label}
                  </Text>
                </Touch>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>제목</Text>
          <TextInput
            style={styles.input}
            placeholder="제목을 입력하세요"
            placeholderTextColor={COLORS.textTertiary}
            value={title}
            onChangeText={setTitle}
            maxLength={POST_TITLE_MAX_LENGTH}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => contentRef.current?.focus()}
            accessibilityLabel="제목"
          />

          <Text style={styles.fieldLabel}>내용</Text>
          <TextInput
            ref={contentRef}
            style={[styles.input, styles.contentInput]}
            placeholder="내용을 입력하세요"
            placeholderTextColor={COLORS.textTertiary}
            value={content}
            onChangeText={setContent}
            multiline
            accessibilityLabel="내용"
          />
          <Text style={styles.hint}>
            앱에서는 글자 서식 없이 작성해요. 줄바꿈은 그대로 유지되고, 웹에서도
            같은 문단으로 보여요.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tipsHead}>
            <Lightbulb size={normalize(16)} color={COLORS.primary} />
            <Text style={styles.tipsTitle}>
              {`${boardLabel(category)} 작성 팁`}
            </Text>
          </View>
          {BOARD_TIPS[category].map(tip => (
            <View key={tip} style={styles.tipRow}>
              <Text style={styles.tipDot}>·</Text>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      {!isKeyboardVisible && (
        <View style={styles.footer}>
          {missingHint && <Text style={styles.footerHint}>{missingHint}</Text>}
          <Touch
            big
            accessibilityRole="button"
            style={[
              styles.submitButton,
              !canSubmit && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!canSubmit}
            accessibilityLabel={isEditMode ? '수정 완료' : '게시글 등록하기'}
            accessibilityState={{ disabled: !canSubmit, busy: isPending }}
          >
            {isPending && <Spinner color="#4B5563" trackColor="#D1D5DB" />}
            <Text
              style={[
                styles.submitButtonText,
                !canSubmit && styles.submitButtonTextDisabled,
              ]}
            >
              {isPending
                ? isEditMode
                  ? '수정 중…'
                  : '등록 중…'
                : isEditMode
                ? '수정 완료'
                : '게시글 등록하기'}
            </Text>
          </Touch>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
