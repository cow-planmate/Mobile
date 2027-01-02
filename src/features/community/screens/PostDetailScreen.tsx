import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, StatusBar } from 'react-native';
import Touch from '../../../components/ui/Touch';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import CheckCircle2 from 'lucide-react-native/dist/esm/icons/circle-check';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import ThumbsDown from 'lucide-react-native/dist/esm/icons/thumbs-down';
import ThumbsUp from 'lucide-react-native/dist/esm/icons/thumbs-up';
import { normalize } from '../../../utils/normalize';
import {
  getBackendErrorMessage,
  getResourceLoadError,
} from '../../../utils/errorHandler';
import { useAuthStore } from '../../../store/useAuthStore';
import { useRequireLogin } from '../../../hooks/useRequireLogin';
import { useAlert } from '../../../contexts/AlertContext';
import { CommunityStackParamList } from '../../../navigation/types';
import {
  useDeletePost,
  usePost,
  usePosts,
  useReactToPost,
  useUpdateAnswered,
} from '../hooks/queries';
import PostContentView from '../components/PostContentView';
import PostListItem, { PostListDivider } from '../components/PostListItem';
import PostTypeBadges from '../components/PostTypeBadges';
import DetailLoadFailure from '../components/DetailLoadFailure';
import {
  DetailBodySkeleton,
  DetailSkeleton,
} from '../components/CommunitySkeletons';
import CommentSection from '../components/CommentSection';
import UserAvatar from '../components/UserAvatar';
import PublicProfileModal from '../components/PublicProfileModal';
import ReportPostButton from '../components/ReportPostButton';
import SendMessageButton from '../../social/components/SendMessageButton';
import { hasWebOnlyContent } from '../utils/webOnlyContent';
import { ReactionType } from '../types';
import { BoardKey, boardLabel } from '../constants/board';
import { styles, COLORS } from './PostDetailScreen.styles';
import { useSubmitLock } from '../../../hooks/useSubmitLock';
import BackTopBar from '../../../components/common/BackTopBar';
import { retryButtons } from '../../../utils/retryButtons';

type DetailRoute = RouteProp<CommunityStackParamList, 'CommunityDetail'>;

export default function PostDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<DetailRoute>();
  const { showAlert } = useAlert();
  const [isAuthorProfileVisible, setAuthorProfileVisible] = useState(false);

  const postId = route.params?.postId;
  const user = useAuthStore(state => state.user);
  const requireLogin = useRequireLogin();

  const {
    data: post,
    isLoading,
    isPlaceholderData,
    isError,
    error,
    refetch,
    isFetching,
  } = usePost(postId, false, true);
  const react = useReactToPost(postId ?? '');
  const updateAnswered = useUpdateAnswered(postId ?? '');
  const deletePost = useDeletePost();

  const isAuthor = !!post && user?.userId === post.userId;

  /**
   * 글 아래에 같은 게시판의 다음 글을 붙인다.
   *
   * 목록으로 나갔다 들어오지 않고 계속 읽을 수 있어야 한다. 다만 목록을 통째로
   * 옮기면 상세가 목록이 되므로 다섯 줄만 두고 나머지는 '전체 보기'로 넘긴다.
   */
  const boardCategory = (post?.category ?? 'free') as BoardKey;
  const boardPosts = usePosts(boardCategory, 'latest', '');
  const otherPosts = useMemo(
    () =>
      (boardPosts.data?.pages[0]?.items ?? [])
        .filter(item => String(item.id) !== String(postId))
        .slice(0, 5),
    [boardPosts.data, postId],
  );

  const openPost = useCallback(
    (nextPostId: string) => {
      // push면 글을 타고 넘어갈 때마다 스택이 쌓여 뒤로가기를 그 횟수만큼 눌러야 한다.
      navigation.replace('CommunityDetail', { postId: nextPostId });
    },
    [navigation],
  );

  const reactLock = useSubmitLock();
  const postActionLock = useSubmitLock();
  const handleReact = (type: ReactionType) =>
    requireLogin('react', () =>
      reactLock.runExclusive(async () => {
        try {
          await react.mutateAsync(type);
        } catch (error) {
          showAlert({
            title: '반응을 남기지 못했어요',
            message: getBackendErrorMessage(error),
            buttons: retryButtons(() => void handleReact(type)),
          });
        }
      }),
    );

  const handleEdit = () => {
    if (!post) return;
    // 앱은 글자만 다시 저장하므로, 그대로 열면 사진과 서식이 사라진다.
    if (hasWebOnlyContent(post)) {
      showAlert({
        title: '이 글은 웹에서 수정해 주세요',
        message: '앱에서 수정하면 글에 넣은 사진과 글자 서식이 사라져요.',
      });
      return;
    }
    navigation.navigate('CommunityCreate', { postId: String(post.id) });
  };

  const deleteNow = async () => {
    if (!post) return;
    try {
      await deletePost.mutateAsync(post.id);
      navigation.goBack();
    } catch (error) {
      showAlert({
        title: '게시글을 삭제하지 못했어요',
        message: getBackendErrorMessage(error),
        buttons: retryButtons(() => void deleteNow()),
      });
    }
  };

  const handleDelete = () => {
    if (!post) return;
    showAlert({
      title: '게시글을 삭제할까요?',
      message: '되돌릴 수 없어요.',
      buttons: [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => void deleteNow(),
        },
      ],
    });
  };

  const renderTopBar = (right?: React.ReactNode) => (
    <BackTopBar
      title="게시글"
      onBack={() => navigation.goBack()}
      right={right}
      safeTop
    />
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        {renderTopBar()}
        <DetailSkeleton label="게시글을 불러오는 중" />
      </View>
    );
  }

  // 응답은 왔지만 글이 비어 있으면 지워진 글로 본다.
  const failure = getResourceLoadError(
    isError ? error : { response: { status: 404 } },
    '게시글',
  );
  // 이미 받아 둔 글은 새로 확인하다 연결이 끊겨도 가리지 않는다.
  if (!post || (isError && !failure.canRetry)) {
    return (
      <View style={styles.container}>
        {renderTopBar()}
        <DetailLoadFailure
          failure={
            failure.canRetry
              ? { ...failure, title: '글을 불러오지 못했어요' }
              : failure
          }
          isFetching={isFetching}
          onRetry={() => refetch()}
          onBack={() => navigation.goBack()}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'#FFFFFF'} />
      {renderTopBar(
        !isAuthor && (
          <View style={styles.topBarActions}>
            <SendMessageButton target={post} />
            <ReportPostButton postId={post.id} />
          </View>
        ),
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        // 키보드가 열려 있어도 댓글 보내기가 한 번에 눌리게 한다.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollBody}
      >
        <View style={[styles.band, styles.bandUnderTopBar]} />

        <View style={styles.block}>
          <View style={styles.header}>
            {post.category === 'qna' && (
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusTag,
                    post.isAnswered
                      ? styles.statusTagAnswered
                      : styles.statusTagPending,
                  ]}
                >
                  <PostTypeBadges post={post} category={post.category} />
                </View>
              </View>
            )}

            <Text style={styles.title}>{post.title}</Text>

            <View style={styles.metaRow}>
              <Touch
                accessibilityRole="button"
                accessibilityLabel={`${post.author} 프로필 보기`}
                style={styles.authorTouchable}
                onPress={() =>
                  requireLogin('profile', () => setAuthorProfileVisible(true))
                }
                hitSlop={6}
              >
                <UserAvatar
                  name={post.author}
                  imageUrl={post.authorImage}
                  avatarHash={post.authorAvatarHash}
                  size={normalize(28)}
                />
                <Text style={styles.metaAuthor}>{post.author}</Text>
              </Touch>
              <Text style={styles.metaText}>· {post.createdAt}</Text>
              <View
                style={styles.metaViews}
                accessible
                accessibilityLabel={`조회 ${post.views.toLocaleString()}`}
              >
                <Eye size={normalize(13)} color="#646B78" />
                <Text style={styles.metaText}>
                  {post.views.toLocaleString()}
                </Text>
              </View>
            </View>

            {isAuthor && (
              <View style={styles.authorActions}>
                {post.category === 'qna' && (
                  <Touch
                    accessibilityRole="button"
                    style={[
                      styles.authorActionButton,
                      styles.authorActionAccent,
                    ]}
                    onPress={() =>
                      postActionLock.runExclusive(() =>
                        updateAnswered.mutateAsync(!post.isAnswered),
                      )
                    }
                    disabled={
                      updateAnswered.isPending || postActionLock.isSubmitting
                    }
                    accessibilityState={{
                      disabled:
                        updateAnswered.isPending || postActionLock.isSubmitting,
                    }}
                  >
                    <CheckCircle2 size={normalize(15)} color={'#1344FF'} />
                    <Text
                      style={[
                        styles.authorActionText,
                        styles.authorActionAccentText,
                      ]}
                    >
                      {post.isAnswered ? '답변대기로 변경' : '답변완료로 표시'}
                    </Text>
                  </Touch>
                )}
                <Touch
                  accessibilityRole="button"
                  style={styles.authorActionButton}
                  onPress={handleEdit}
                >
                  <Text style={styles.authorActionText}>수정</Text>
                </Touch>
                <Touch
                  accessibilityRole="button"
                  style={[styles.authorActionButton, styles.authorActionDanger]}
                  onPress={handleDelete}
                >
                  <Text
                    style={[
                      styles.authorActionText,
                      styles.authorActionDangerText,
                    ]}
                  >
                    삭제
                  </Text>
                </Touch>
              </View>
            )}
          </View>
        </View>

        {isPlaceholderData ? (
          <>
            <View style={styles.band} />
            <View style={styles.block}>
              <DetailBodySkeleton label="게시글을 불러오는 중" />
            </View>
          </>
        ) : (
          <Animated.View
            entering={FadeIn.duration(150)}
            style={styles.loadedBody}
          >
            <View style={styles.band} />

            <View style={styles.block}>
              <View style={styles.body}>
                <PostContentView
                  content={post.content}
                  contentText={post.contentText}
                />
              </View>

              <View style={styles.reactionRow}>
                <Touch
                  accessibilityRole="button"
                  style={[
                    styles.reactionButton,
                    post.myReaction === 'like' && styles.reactionButtonActive,
                  ]}
                  onPress={() => handleReact('like')}
                  disabled={react.isPending || reactLock.isSubmitting}
                  accessibilityState={{
                    selected: post.myReaction === 'like',
                    disabled: react.isPending || reactLock.isSubmitting,
                  }}
                >
                  <ThumbsUp
                    size={normalize(14)}
                    color={
                      post.myReaction === 'like'
                        ? '#1344FF'
                        : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.reactionText,
                      post.myReaction === 'like' && styles.reactionTextActive,
                    ]}
                  >
                    추천 {post.likes.toLocaleString()}
                  </Text>
                </Touch>

                <Touch
                  accessibilityRole="button"
                  style={[
                    styles.reactionButton,
                    post.myReaction === 'dislike' &&
                      styles.reactionButtonActiveDislike,
                  ]}
                  onPress={() => handleReact('dislike')}
                  disabled={react.isPending || reactLock.isSubmitting}
                  accessibilityState={{
                    selected: post.myReaction === 'dislike',
                    disabled: react.isPending || reactLock.isSubmitting,
                  }}
                >
                  <ThumbsDown
                    size={normalize(14)}
                    color={
                      post.myReaction === 'dislike'
                        ? COLORS.text
                        : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.reactionText,
                      post.myReaction === 'dislike' &&
                        styles.reactionTextActiveDislike,
                    ]}
                  >
                    비추천 {post.dislikes}
                  </Text>
                </Touch>
              </View>
            </View>

            <View style={styles.band} />

            <View
              style={[
                styles.block,
                otherPosts.length === 0 && styles.blockFill,
              ]}
            >
              <CommentSection postId={post.id} commentCount={post.comments} />
            </View>

            {otherPosts.length > 0 && (
              <>
                <View style={styles.band} />

                <View style={[styles.block, styles.blockFill]}>
                  <Text style={styles.otherHeading}>
                    {boardLabel(boardCategory)}의 다른 글
                  </Text>
                  {otherPosts.map((item, index) => (
                    <React.Fragment key={item.id}>
                      {index > 0 && <PostListDivider />}
                      <PostListItem
                        item={item}
                        category={boardCategory}
                        onPress={openPost}
                      />
                    </React.Fragment>
                  ))}
                  <Touch
                    style={styles.otherMore}
                    onPress={() =>
                      // 마이페이지에서 연 글이어도 커뮤니티 탭의 목록으로 간다.
                      navigation.popTo('MainTabs', {
                        screen: 'CommunityTab',
                        params: {
                          screen: 'CommunityMain',
                          params: { category: boardCategory },
                          pop: true,
                        },
                      })
                    }
                    accessibilityRole="button"
                  >
                    <Text style={styles.otherMoreText}>
                      {boardLabel(boardCategory)} 전체 보기
                    </Text>
                    <ChevronRight
                      size={normalize(15)}
                      color={COLORS.textTertiary}
                      strokeWidth={2}
                    />
                  </Touch>
                </View>
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>

      <PublicProfileModal
        visible={isAuthorProfileVisible}
        onClose={() => setAuthorProfileVisible(false)}
        userId={post.userId ?? null}
        fallbackName={post.author}
        fallbackImageUrl={post.authorImage}
        avatarHash={post.authorAvatarHash}
      />
    </View>
  );
}
