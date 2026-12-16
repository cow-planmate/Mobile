import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import CornerDownRight from 'lucide-react-native/dist/esm/icons/corner-down-right';
import Send from 'lucide-react-native/dist/esm/icons/send';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { getBackendErrorMessage } from '../../../utils/errorHandler';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import { useAlert } from '../../../contexts/AlertContext';
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useUpdateComment,
} from '../hooks/queries';
import { CommunityComment } from '../types';
import { mergeCommentPages } from '../utils/commentPages';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import UserAvatar from './UserAvatar';
import PublicProfileModal from './PublicProfileModal';
import SendMessageButton from '../../social/components/SendMessageButton';

interface CommentSectionProps {
  postId: number;
  commentCount: number;
  /** 피드 게시글이면 /api/feed 계약을 탄다 (커뮤니티와 ID 체계가 다르다) */
  feed?: boolean;
}

interface CommentComposerProps {
  placeholder: string;
  editable?: boolean;
  submitting?: boolean;
  /** 입력할 수 없는 상태(비회원)에서 입력칸·등록 버튼을 눌렀을 때. */
  onLockedPress?: () => void;

  containerStyle?: StyleProp<ViewStyle>;

  onSubmit: (text: string) => Promise<boolean>;
}

const CommentComposer = React.memo(function CommentComposer({
  placeholder,
  editable = true,
  submitting = false,
  onLockedPress,
  containerStyle,
  onSubmit,
}: CommentComposerProps) {
  const [text, setText] = useState('');

  const handlePress = async () => {
    if (!editable) {
      onLockedPress?.();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    if (await onSubmit(trimmed)) {
      setText('');
    }
  };

  return (
    <View style={containerStyle ?? styles.inputRow}>
      {!editable && onLockedPress ? (
        <Pressable
          style={styles.lockedInput}
          onPress={onLockedPress}
          accessibilityRole="button"
          accessibilityLabel={placeholder}
        >
          <Text style={styles.lockedInputText}>{placeholder}</Text>
        </Pressable>
      ) : (
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={tokens.colors.textTertiary}
          value={text}
          onChangeText={setText}
          editable={editable}
          multiline
          accessibilityLabel={placeholder}
        />
      )}
      <TouchableOpacity
        style={[styles.sendButton, !editable && styles.sendButtonDisabled]}
        onPress={handlePress}
        disabled={(!editable && !onLockedPress) || submitting}
        accessibilityRole="button"
        accessibilityLabel="댓글 등록"
        hitSlop={8}
        accessibilityState={{
          disabled: (!editable && !onLockedPress) || submitting,
        }}
      >
        <Send size={normalize(15)} color={tokens.colors.white} />
      </TouchableOpacity>
    </View>
  );
});

interface CommentEditorProps {
  initialValue: string;
  onSubmit: (text: string) => void;
  onCancel: () => void;
}

const CommentEditor = React.memo(function CommentEditor({
  initialValue,
  onSubmit,
  onCancel,
}: CommentEditorProps) {
  const [text, setText] = useState(initialValue);

  return (
    <View>
      <TextInput
        style={styles.editInput}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        accessibilityLabel="댓글 수정"
      />
      <View style={styles.commentActions}>
        <TouchableOpacity onPress={() => onSubmit(text)} hitSlop={6}>
          <Text style={styles.actionPrimary}>저장</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onCancel} hitSlop={6}>
          <Text style={styles.action}>취소</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function CommentSection({
  postId,
  commentCount,
  feed = false,
}: CommentSectionProps) {
  const { showAlert } = useAlert();
  const user = useAuthStore(state => state.user);
  const isLoggedIn = !!user;

  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [profileTarget, setProfileTarget] = useState<CommunityComment | null>(
    null,
  );

  const commentsQuery = useComments(postId, 20, feed);
  const createComment = useCreateComment(postId, feed);
  const updateComment = useUpdateComment(postId, feed);
  const deleteComment = useDeleteComment(postId, feed);

  const { topLevel, repliesByParent } = useMemo(() => {
    const items = mergeCommentPages(commentsQuery.data?.pages);
    const ids = new Set(items.map(c => c.id));
    const top: CommunityComment[] = [];
    const byParent = new Map<number, CommunityComment[]>();

    items.forEach(comment => {
      if (comment.parentId != null && ids.has(comment.parentId)) {
        const list = byParent.get(comment.parentId) ?? [];
        list.push(comment);
        byParent.set(comment.parentId, list);
      } else {
        top.push(comment);
      }
    });

    return { topLevel: top, repliesByParent: byParent };
  }, [commentsQuery.data?.pages]);

  const requireLogin = useRequireLogin();

  const commentLock = useSubmitLock();
  const replyLock = useSubmitLock();
  const editLock = useSubmitLock();
  const deleteLock = useSubmitLock();

  const handleSubmit = useCallback(
    async (text: string) => {
      if (!isLoggedIn) {
        requireLogin('comment', () => undefined);
        return false;
      }

      const result = await commentLock.runExclusive(async () => {
        try {
          await createComment.mutateAsync({ content: text });
          return true;
        } catch (error) {
          showAlert({
            title: '댓글 등록 실패',
            message: getBackendErrorMessage(error),
            type: 'error',
          });
          return false;
        }
      });
      return result ?? false;
    },
    [commentLock, createComment, isLoggedIn, requireLogin, showAlert],
  );

  const handleReplySubmit = useCallback(
    async (parentId: number, text: string) => {
      const result = await replyLock.runExclusive(async () => {
        try {
          await createComment.mutateAsync({ content: text, parentId });
          setReplyingTo(null);
          return true;
        } catch (error) {
          showAlert({
            title: '답글 등록 실패',
            message: getBackendErrorMessage(error),
            type: 'error',
          });
          return false;
        }
      });
      return result ?? false;
    },
    [createComment, replyLock, showAlert],
  );

  const handleEditSubmit = async (commentId: number, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    await editLock.runExclusive(async () => {
      try {
        await updateComment.mutateAsync({ commentId, content: trimmed });
        setEditingId(null);
      } catch (error) {
        showAlert({
          title: '댓글 수정 실패',
          message: getBackendErrorMessage(error),
          type: 'error',
        });
      }
    });
  };

  const handleDelete = (commentId: number, hasReplies: boolean) => {
    showAlert({
      title: '댓글 삭제',
      message: hasReplies
        ? '댓글을 삭제할까요? 답글도 함께 삭제됩니다.'
        : '댓글을 삭제할까요?',
      type: 'confirm',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () =>
            deleteLock.runExclusive(async () => {
              try {
                await deleteComment.mutateAsync(commentId);
              } catch (error) {
                showAlert({
                  title: '댓글 삭제 실패',
                  message: getBackendErrorMessage(error),
                  type: 'error',
                });
              }
            }),
        },
      ],
    });
  };

  const renderComment = (comment: CommunityComment, isReply: boolean) => {
    const isAuthor = user?.userId === comment.userId;
    const replies = repliesByParent.get(comment.id) ?? [];
    const isEditing = editingId === comment.id;

    return (
      <View key={comment.id}>
        <View style={[styles.comment, isReply && styles.commentReply]}>
          {isReply && (
            <CornerDownRight
              size={normalize(13)}
              color="#D1D5DB"
              style={styles.replyIcon}
            />
          )}
          <TouchableOpacity
            onPress={() =>
              requireLogin('profile', () => setProfileTarget(comment))
            }
            disabled={comment.authorDeleted}
            accessibilityRole="button"
            accessibilityLabel={`${comment.author} 프로필 보기`}
          >
            <UserAvatar
              name={comment.author}
              imageUrl={comment.authorImage}
              avatarHash={comment.authorAvatarHash}
              size={normalize(isReply ? 28 : 32)}
            />
          </TouchableOpacity>
          <View style={styles.commentBody}>
            <View style={styles.commentMeta}>
              <Text
                style={styles.commentAuthor}
                onPress={
                  comment.authorDeleted
                    ? undefined
                    : () =>
                        requireLogin('profile', () => setProfileTarget(comment))
                }
              >
                {comment.author}
              </Text>
              <Text style={styles.commentTime}>{comment.createdAt}</Text>
            </View>

            {isEditing ? (
              <CommentEditor
                initialValue={comment.content}
                onSubmit={text => handleEditSubmit(comment.id, text)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <>
                <Text style={styles.commentText}>{comment.content}</Text>
                <View style={styles.commentActions}>
                  {!isReply && isLoggedIn && (
                    <TouchableOpacity
                      onPress={() => {
                        setReplyingTo(
                          replyingTo === comment.id ? null : comment.id,
                        );
                        setEditingId(null);
                      }}
                      hitSlop={6}
                    >
                      <Text style={[styles.action, styles.actionBold]}>
                        답글 달기
                      </Text>
                    </TouchableOpacity>
                  )}
                  <SendMessageButton compact target={comment} />
                  {isAuthor && (
                    <>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingId(comment.id);
                          setReplyingTo(null);
                        }}
                        hitSlop={6}
                      >
                        <Text style={styles.action}>수정</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          handleDelete(comment.id, replies.length > 0)
                        }
                        hitSlop={6}
                      >
                        <Text style={styles.actionDanger}>삭제</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </>
            )}
          </View>
        </View>

        {replyingTo === comment.id && (
          <CommentComposer
            placeholder={`@${comment.author}님에게 답글 작성...`}
            containerStyle={styles.replyInputRow}
            submitting={createComment.isPending || replyLock.isSubmitting}
            onSubmit={text => handleReplySubmit(comment.id, text)}
          />
        )}

        {replies.map(reply => renderComment(reply, true))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          댓글 {commentCount.toLocaleString()}
        </Text>
      </View>

      <CommentComposer
        placeholder={
          isLoggedIn ? '댓글을 입력하세요' : '댓글을 작성하려면 로그인하세요.'
        }
        editable={isLoggedIn}
        onLockedPress={() => requireLogin('comment', () => undefined)}
        submitting={createComment.isPending || commentLock.isSubmitting}
        onSubmit={handleSubmit}
      />

      {commentsQuery.isLoading ? (
        <Spinner color={tokens.colors.primary} style={styles.loading} />
      ) : topLevel.length === 0 ? (
        <Text style={styles.empty}>첫 댓글을 남겨보세요!</Text>
      ) : (
        <>
          {topLevel.map(comment => renderComment(comment, false))}
          {commentsQuery.hasNextPage && (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={() => void commentsQuery.fetchNextPage()}
              disabled={commentsQuery.isFetchingNextPage}
              accessibilityState={{
                disabled: commentsQuery.isFetchingNextPage,
              }}
            >
              {commentsQuery.isFetchingNextPage ? (
                <Spinner color={tokens.colors.primary} />
              ) : (
                <Text style={styles.loadMoreText}>댓글 더 보기</Text>
              )}
            </TouchableOpacity>
          )}
        </>
      )}
      <PublicProfileModal
        visible={!!profileTarget}
        onClose={() => setProfileTarget(null)}
        userId={profileTarget?.userId ?? null}
        fallbackName={profileTarget?.author}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 위쪽을 가르는 회색은 화면이 띠로 깔아 준다 — 여기서 또 그리면 두 겹이 된다.
  container: {
    paddingHorizontal: normalize(18),
    paddingVertical: normalize(20),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: normalize(12),
  },
  headerTitle: {
    fontSize: normalize(18),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: normalize(8),
    marginBottom: normalize(20),
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: normalize(8),
    marginLeft: normalize(43),
    marginTop: normalize(12),
  },
  // 비회원에게 입력칸 대신 보이는 자리. 눌러서 로그인 유도 시트를 연다.
  lockedInput: {
    flex: 1,
    minHeight: normalize(38),
    justifyContent: 'center',
    paddingHorizontal: normalize(12),
    borderRadius: tokens.radius.l,
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.border,
  },
  lockedInputText: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textTertiary,
  },
  input: {
    flex: 1,
    minHeight: normalize(44),
    maxHeight: normalize(110),
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(11),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
    textAlignVertical: 'top',
  },
  editInput: {
    minHeight: normalize(38),
    marginTop: normalize(4),
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(8),
    borderRadius: tokens.radius.m,
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.borderStrong,
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
    textAlignVertical: 'top',
  },
  // 입력칸과 같은 모서리를 쓴다. 동그라미로 두면 옆의 네모난 입력칸과 따로 논다.
  sendButton: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },

  comment: {
    flexDirection: 'row',
    gap: normalize(11),
    marginBottom: normalize(18),
  },
  commentReply: {
    marginTop: normalize(-4),
    marginLeft: normalize(20),
    gap: normalize(9),
  },
  replyIcon: {
    marginTop: normalize(6),
  },
  commentBody: {
    flex: 1,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: normalize(6),
  },
  commentAuthor: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  commentTime: {
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  commentText: {
    marginTop: normalize(4),
    fontSize: normalize(15),
    lineHeight: normalize(23),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
  },
  // 시안: 글자 단추 한 줄. 눌리는 높이는 36을 지키고 줄 사이는 음수 여백으로 좁힌다.
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: normalize(2),
    marginBottom: normalize(-8),
    marginLeft: normalize(-8),
  },
  action: {
    paddingHorizontal: normalize(8),
    paddingVertical: normalize(9),
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.medium,
    color: '#4B5563',
  },
  actionBold: { fontFamily: tokens.fontFamily.semibold },
  actionPrimary: {
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.primary,
  },
  actionDanger: {
    paddingHorizontal: normalize(8),
    paddingVertical: normalize(9),
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.medium,
    color: '#DC2626',
  },

  loading: {
    marginVertical: normalize(20),
  },
  empty: {
    textAlign: 'center',
    marginVertical: normalize(24),
    fontSize: normalize(12),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textTertiary,
  },
  loadMoreButton: {
    marginTop: normalize(18),
    width: '100%',
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
  },
  loadMoreText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.semibold,
    color: '#4B5563',
  },
});
