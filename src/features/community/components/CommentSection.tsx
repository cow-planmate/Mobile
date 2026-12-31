import React, { useCallback, useMemo, useState } from 'react';
import {
  Keyboard,
  View,
  Text,
  TextInput,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import { Spinner } from '../../../components/common/LoadingSpinner';
import CornerDownRight from 'lucide-react-native/dist/esm/icons/corner-down-right';
import Send from 'lucide-react-native/dist/esm/icons/send';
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
import { EmptyState } from '../../../components/ui';
import { CommentListSkeleton } from './CommunitySkeletons';
import UserAvatar from './UserAvatar';
import PublicProfileModal from './PublicProfileModal';
import SendMessageButton from '../../social/components/SendMessageButton';
import { retryButtons } from '../../../utils/retryButtons';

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

  /** 실패하면 onRetry로 같은 글을 다시 보낼 수 있다. */
  onSubmit: (text: string, onRetry: () => void) => Promise<boolean>;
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
  const canSend = editable && text.trim().length > 0;
  const isActive = canSend && !submitting;
  // 비회원은 눌러서 로그인 안내를 열 수 있으므로 막지 않는다.
  const isDisabled = submitting || (editable ? !canSend : !onLockedPress);

  const handlePress = async () => {
    if (!editable) {
      onLockedPress?.();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    if (await onSubmit(trimmed, () => void handlePress())) {
      setText('');
      // 방금 단 댓글이 키보드에 가리지 않게 한다.
      Keyboard.dismiss();
    }
  };

  return (
    <View style={containerStyle ?? styles.inputRow}>
      {!editable && onLockedPress ? (
        <Touch
          style={styles.lockedInput}
          onPress={onLockedPress}
          accessibilityRole="button"
          accessibilityLabel={placeholder}
        >
          <Text style={styles.lockedInputText}>{placeholder}</Text>
        </Touch>
      ) : (
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={'#6B7280'}
          value={text}
          onChangeText={setText}
          editable={editable}
          multiline
          accessibilityLabel={placeholder}
        />
      )}
      <Touch
        style={[styles.sendButton, !isActive && styles.sendButtonDisabled]}
        onPress={handlePress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel="댓글 등록"
        hitSlop={8}
        accessibilityState={{ disabled: isDisabled, busy: submitting }}
      >
        {submitting ? (
          <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
        ) : (
          <Send size={normalize(15)} color={canSend ? '#FFFFFF' : '#4B5563'} />
        )}
      </Touch>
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
        <Touch
          onPress={() => onSubmit(text)}
          hitSlop={6}
          accessibilityRole="button"
        >
          <Text style={styles.actionPrimary}>저장</Text>
        </Touch>
        <Touch
          onPress={onCancel}
          hitSlop={6}
          accessibilityRole="button"
        >
          <Text style={styles.action}>취소</Text>
        </Touch>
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
    async (text: string, onRetry: () => void) => {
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
            title: '댓글을 등록하지 못했어요',
            message: getBackendErrorMessage(error),
            buttons: retryButtons(onRetry),
          });
          return false;
        }
      });
      return result ?? false;
    },
    [commentLock, createComment, isLoggedIn, requireLogin, showAlert],
  );

  const handleReplySubmit = useCallback(
    async (parentId: number, text: string, onRetry: () => void) => {
      const result = await replyLock.runExclusive(async () => {
        try {
          await createComment.mutateAsync({ content: text, parentId });
          setReplyingTo(null);
          return true;
        } catch (error) {
          showAlert({
            title: '답글을 등록하지 못했어요',
            message: getBackendErrorMessage(error),
            buttons: retryButtons(onRetry),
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
          title: '댓글을 수정하지 못했어요',
          message: getBackendErrorMessage(error),
          buttons: retryButtons(() =>
            void handleEditSubmit(commentId, text),
          ),
        });
      }
    });
  };

  const deleteNow = (commentId: number): Promise<void> =>
    deleteLock.runExclusive(async () => {
      try {
        await deleteComment.mutateAsync(commentId);
      } catch (error) {
        showAlert({
          title: '댓글을 삭제하지 못했어요',
          message: getBackendErrorMessage(error),
          buttons: retryButtons(() => void deleteNow(commentId)),
        });
      }
    });

  const handleDelete = (commentId: number, hasReplies: boolean) => {
    showAlert({
      title: '댓글을 삭제할까요?',
      message: hasReplies
        ? '답글도 함께 삭제되고, 되돌릴 수 없어요.'
        : '되돌릴 수 없어요.',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => void deleteNow(commentId),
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
          <Touch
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
          </Touch>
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
                    <Touch
                      accessibilityRole="button"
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
                    </Touch>
                  )}
                  <SendMessageButton compact target={comment} />
                  {isAuthor && (
                    <>
                      <Touch
                        accessibilityRole="button"
                        onPress={() => {
                          setEditingId(comment.id);
                          setReplyingTo(null);
                        }}
                        hitSlop={6}
                      >
                        <Text style={styles.action}>수정</Text>
                      </Touch>
                      <Touch
                        accessibilityRole="button"
                        onPress={() =>
                          handleDelete(comment.id, replies.length > 0)
                        }
                        hitSlop={6}
                      >
                        <Text style={styles.actionDanger}>삭제</Text>
                      </Touch>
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
            onSubmit={(text, onRetry) =>
              handleReplySubmit(comment.id, text, onRetry)
            }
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
        <CommentListSkeleton />
      ) : commentsQuery.isError && !commentsQuery.data ? (
        <EmptyState
          plain
          title="댓글을 불러오지 못했어요"
          description="인터넷 연결을 확인하고 다시 시도해 주세요."
          actionLabel="다시 시도"
          onAction={() => void commentsQuery.refetch()}
          style={styles.loadFailed}
        />
      ) : topLevel.length === 0 ? (
        <Text style={styles.empty}>첫 댓글을 남겨 보세요!</Text>
      ) : (
        <>
          {topLevel.map(comment => renderComment(comment, false))}
          {commentsQuery.hasNextPage && (
            <Touch
              accessibilityRole="button"
              accessibilityLabel="댓글 더 보기"
              style={styles.loadMoreButton}
              onPress={() => void commentsQuery.fetchNextPage()}
              disabled={commentsQuery.isFetchingNextPage}
              accessibilityState={{
                disabled: commentsQuery.isFetchingNextPage,
                busy: commentsQuery.isFetchingNextPage,
              }}
            >
              {commentsQuery.isFetchingNextPage ? (
                <Spinner color={'#1344FF'} />
              ) : (
                <Text style={styles.loadMoreText}>댓글 더 보기</Text>
              )}
            </Touch>
          )}
        </>
      )}
      <PublicProfileModal
        visible={!!profileTarget}
        onClose={() => setProfileTarget(null)}
        userId={profileTarget?.userId ?? null}
        fallbackName={profileTarget?.author}
        fallbackImageUrl={profileTarget?.authorImage}
        avatarHash={profileTarget?.authorAvatarHash}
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
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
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
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  lockedInputText: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  input: {
    flex: 1,
    minHeight: normalize(44),
    maxHeight: normalize(110),
    paddingHorizontal: normalize(13),
    paddingVertical: normalize(11),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    fontSize: normalize(15),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    textAlignVertical: 'top',
  },
  editInput: {
    minHeight: normalize(38),
    marginTop: normalize(4),
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(8),
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
    textAlignVertical: 'top',
  },
  // 입력칸과 같은 모서리를 쓴다. 동그라미로 두면 옆의 네모난 입력칸과 따로 논다.
  sendButton: {
    width: normalize(44),
    height: normalize(44),
    borderRadius: normalize(12),
    backgroundColor: '#1344FF',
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
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  commentTime: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  commentText: {
    marginTop: normalize(4),
    fontSize: normalize(15),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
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
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  actionBold: { fontFamily: 'Pretendard-SemiBold' },
  actionPrimary: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#1344FF',
  },
  actionDanger: {
    paddingHorizontal: normalize(8),
    paddingVertical: normalize(9),
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#DC2626',
  },

  loadFailed: {
    paddingVertical: normalize(28),
  },
  empty: {
    textAlign: 'center',
    marginVertical: normalize(24),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  loadMoreButton: {
    marginTop: normalize(18),
    width: '100%',
    height: normalize(44),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  loadMoreText: {
    fontSize: normalize(15),
    fontFamily: 'Pretendard-SemiBold',
    color: '#4B5563',
  },
});
