import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, EmptyState, SectionHeader } from '../../../components/ui';
import { ProfilePlan } from '../../../hooks/useUserProfile';
import {
  useLikedPosts,
  useMyComments,
  useMyPosts,
} from '../../community/hooks/queries';
import { CommunityComment, CommunityPostSummary } from '../../community/types';
import { normalize } from '../../../utils/normalize';
import { ActivityRowsSkeleton } from './ProfileTabSkeletons';

export type ActivityTab = 'logs' | 'posts' | 'likes' | 'comments';

const CATEGORY_LABEL: Record<string, string> = {
  free: '자유',
  qna: '질문',
  recommend: '추천',
  feed: '여행기',
};

/** 내 활동 화면의 탭. 마이페이지 첫 화면의 줄 이름과 같게 쓴다. */
export const ACTIVITY_TABS: { key: ActivityTab; label: string }[] = [
  { key: 'logs', label: '여행기' },
  { key: 'posts', label: '게시글' },
  { key: 'likes', label: '추천한 글' },
  { key: 'comments', label: '댓글' },
];

const PAGE_STEP = 8;
/** 서버가 한 번에 주는 최대 개수. 이보다 크게 청해도 더 오지 않는다. */
const MAX_SIZE = 50;

const PostRow = ({
  post,
  showCategory = true,
  onPress,
}: {
  post: CommunityPostSummary;
  showCategory?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={styles.activityRow}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={`${post.title} 상세 보기`}
  >
    {showCategory && (
      <Text style={styles.category}>
        {CATEGORY_LABEL[post.category] ?? '커뮤니티'}
      </Text>
    )}
    <Text style={styles.rowTitle} numberOfLines={2}>
      {post.title}
    </Text>
    <Text style={styles.date}>
      {`${
        post.createdAt
      } · 추천 ${post.likes.toLocaleString()} · 댓글 ${post.comments.toLocaleString()}`}
    </Text>
  </TouchableOpacity>
);

const CommentRow = ({
  comment,
  category,
  onPress,
}: {
  comment: CommunityComment;
  category: string;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={styles.activityRow}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel={`${comment.postTitle ?? '게시글'} 상세 보기`}
  >
    <View style={styles.rowMeta}>
      <Text style={styles.category}>{category}</Text>
      <Text style={styles.commentPost} numberOfLines={1}>
        {comment.postTitle ?? '게시글'}
      </Text>
    </View>
    <Text style={styles.commentText} numberOfLines={2}>
      {comment.content}
    </Text>
    <Text style={styles.date}>{comment.createdAt}</Text>
  </TouchableOpacity>
);

const LoadMoreButton = ({ onPress }: { onPress: () => void }) => (
  <TouchableOpacity
    style={styles.loadMoreButton}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="button"
    accessibilityLabel="활동 더 보기"
  >
    <Text style={styles.loadMoreText}>더 보기</Text>
  </TouchableOpacity>
);

export function ProfileFootprintSection({ plans }: { plans: ProfilePlan[] }) {
  return (
    <Card style={styles.card} variant="flat">
      <SectionHeader
        title="여행 발자취"
        count={plans.length > 0 ? `총 ${plans.length}곳` : undefined}
      />
      {plans.length === 0 ? (
        <EmptyState
          title="아직 발자취가 없어요"
          description="완료한 여행을 추가하면 발자취가 쌓여요."
          style={styles.innerEmpty}
        />
      ) : (
        <View style={styles.footprintList}>
          {plans.slice(0, 6).map(plan => (
            <View key={plan.planId} style={styles.footprintRow}>
              <View style={styles.footprintMarker} />
              <View style={styles.footprintText}>
                <Text style={styles.footprintName} numberOfLines={1}>
                  {plan.planName}
                </Text>
                <Text style={styles.footprintDate}>
                  {plan.startDate ?? '일정 날짜 확인 필요'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

/** 여행기와 게시글은 상세 화면이 다르다. */
const useOpenPost = () => {
  const navigation = useNavigation<any>();
  return (postId: number, isFeed: boolean) =>
    navigation.navigate('MainTabs', {
      screen: isFeed ? 'FeedTab' : 'CommunityTab',
      params: {
        screen: isFeed ? 'FeedDetail' : 'CommunityDetail',
        params: { postId: String(postId) },
      },
    });
};

/** 네 탭이 함께 쓰는 틀. 불러오는 중, 실패, 없음, 목록을 가른다. */
function ActivityList({
  loading,
  failed,
  onRetry,
  failTitle,
  emptyTitle,
  emptyDescription,
  browse,
  skeleton,
  onLoadMore,
  children,
}: {
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  failTitle: string;
  emptyTitle: string;
  emptyDescription: string;
  /** 비어 있을 때 둘러볼 곳. */
  browse: 'feed' | 'community';
  skeleton?: 'post' | 'comment';
  /** 더 있을 때만 준다. */
  onLoadMore?: () => void;
  children: React.ReactElement[];
}) {
  const navigation = useNavigation<any>();
  if (loading) return <ActivityRowsSkeleton variant={skeleton} />;
  if (failed) {
    return (
      <EmptyState
        plain
        title={failTitle}
        description="인터넷 연결을 확인하고 다시 시도해 주세요."
        actionLabel="다시 시도"
        onAction={onRetry}
        style={styles.state}
      />
    );
  }
  if (children.length === 0 && !onLoadMore) {
    return (
      <EmptyState
        plain
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={browse === 'feed' ? '여행기 둘러보기' : '커뮤니티 둘러보기'}
        onAction={() =>
          navigation.navigate('MainTabs', {
            screen: browse === 'feed' ? 'FeedTab' : 'CommunityTab',
          })
        }
        style={styles.state}
      />
    );
  }
  return (
    <View>
      {children.map((row, index) => (
        <View key={row.key} style={index > 0 && styles.rowLine}>
          {row}
        </View>
      ))}
      {onLoadMore && <LoadMoreButton onPress={onLoadMore} />}
    </View>
  );
}

function MyTravelLogs() {
  const openPost = useOpenPost();
  const [size, setSize] = useState(PAGE_STEP);
  const { data, isLoading, isError, refetch } = useMyPosts('feed', size);
  const items = data?.items ?? [];
  return (
    <ActivityList
      loading={isLoading}
      failed={isError && !data}
      onRetry={() => void refetch()}
      failTitle="여행기를 불러오지 못했어요"
      emptyTitle="아직 작성한 여행기가 없어요"
      emptyDescription="완성한 일정을 여행기로 공유해 보세요."
      browse="feed"
      onLoadMore={
        (data?.totalElements ?? 0) > items.length && size < MAX_SIZE
          ? () => setSize(size + PAGE_STEP)
          : undefined
      }
    >
      {items.map(post => (
        <PostRow
          key={post.id}
          post={post}
          showCategory={false}
          onPress={() => openPost(post.id, true)}
        />
      ))}
    </ActivityList>
  );
}

function MyPosts() {
  const openPost = useOpenPost();
  const [size, setSize] = useState(PAGE_STEP);
  const { data, isLoading, isError, refetch } = useMyPosts(undefined, size);
  const received = data?.items ?? [];
  return (
    <ActivityList
      loading={isLoading}
      failed={isError && !data}
      onRetry={() => void refetch()}
      failTitle="게시글을 불러오지 못했어요"
      emptyTitle="작성한 글이 없어요"
      emptyDescription="여행 이야기나 궁금한 점을 남겨보세요."
      browse="community"
      onLoadMore={
        (data?.totalElements ?? 0) > received.length && size < MAX_SIZE
          ? () => setSize(size + PAGE_STEP)
          : undefined
      }
    >
      {received
        .filter(post => post.category !== 'feed')
        .map(post => (
          <PostRow
            key={post.id}
            post={post}
            onPress={() => openPost(post.id, false)}
          />
        ))}
    </ActivityList>
  );
}

/**
 * 여행기 쪽과 게시글 쪽에서 받은 목록을 최근 순으로 합친다.
 *
 * 양쪽에서 size개씩 받아 앞에서 size개만 보이므로 순서가 빠지거나 뒤바뀌지 않는다.
 */
const mergeRecent = <T,>(
  feed: T[],
  community: T[],
  timeOf: (item: T) => string,
  size: number,
) =>
  [
    ...feed.map(item => ({ item, isFeed: true })),
    ...community.map(item => ({ item, isFeed: false })),
  ]
    .sort((a, b) => timeOf(b.item).localeCompare(timeOf(a.item)))
    .slice(0, size);

function LikedPosts() {
  const openPost = useOpenPost();
  const [size, setSize] = useState(PAGE_STEP);
  const feed = useLikedPosts('feed', size);
  const community = useLikedPosts(undefined, size);
  const rows = mergeRecent(
    feed.data?.items ?? [],
    (community.data?.items ?? []).filter(post => post.category !== 'feed'),
    post => post.actedAt ?? post.createdAtIso,
    size,
  );
  const total =
    (feed.data?.totalElements ?? 0) + (community.data?.totalElements ?? 0);
  return (
    <ActivityList
      loading={feed.isLoading || community.isLoading}
      failed={
        (feed.isError && !feed.data) ||
        (community.isError && !community.data)
      }
      onRetry={() => {
        void feed.refetch();
        void community.refetch();
      }}
      failTitle="추천한 글을 불러오지 못했어요"
      emptyTitle="추천한 글이 없어요"
      emptyDescription="마음에 드는 글을 추천하면 여기에 모여요."
      browse="community"
      onLoadMore={
        total > size && size < MAX_SIZE
          ? () => setSize(size + PAGE_STEP)
          : undefined
      }
    >
      {rows.map(({ item, isFeed }) => (
        <PostRow
          key={`${isFeed ? 'feed' : 'post'}-${item.id}`}
          post={isFeed ? { ...item, category: 'feed' } : item}
          onPress={() => openPost(item.id, isFeed)}
        />
      ))}
    </ActivityList>
  );
}

function MyCommentList() {
  const openPost = useOpenPost();
  const [size, setSize] = useState(PAGE_STEP);
  const feed = useMyComments(size, true);
  const community = useMyComments(size);
  const rows = mergeRecent(
    feed.data?.items ?? [],
    community.data?.items ?? [],
    comment => comment.createdAtIso,
    size,
  );
  const total =
    (feed.data?.totalElements ?? 0) + (community.data?.totalElements ?? 0);
  return (
    <ActivityList
      loading={feed.isLoading || community.isLoading}
      failed={
        (feed.isError && !feed.data) ||
        (community.isError && !community.data)
      }
      onRetry={() => {
        void feed.refetch();
        void community.refetch();
      }}
      failTitle="댓글을 불러오지 못했어요"
      emptyTitle="작성한 댓글이 없어요"
      emptyDescription="글에 댓글을 남기면 여기에 모여요."
      browse="community"
      skeleton="comment"
      onLoadMore={
        total > size && size < MAX_SIZE
          ? () => setSize(size + PAGE_STEP)
          : undefined
      }
    >
      {rows.map(({ item, isFeed }) => (
        <CommentRow
          key={`${isFeed ? 'feed' : 'post'}-${item.id}`}
          comment={item}
          category={
            isFeed
              ? '여행기'
              : CATEGORY_LABEL[item.postCategory ?? ''] ?? '커뮤니티'
          }
          onPress={() => openPost(item.postId, isFeed)}
        />
      ))}
    </ActivityList>
  );
}

/** 내 활동 화면에서 고른 탭의 목록. 연 탭의 것만 불러온다. */
export function ProfileActivityList({ tab }: { tab: ActivityTab }) {
  switch (tab) {
    case 'logs':
      return <MyTravelLogs />;
    case 'posts':
      return <MyPosts />;
    case 'likes':
      return <LikedPosts />;
    case 'comments':
      return <MyCommentList />;
  }
}

const styles = StyleSheet.create({
  // 회색 바탕 위에 올라오는 흰 카드. 안쪽 줄은 옅은 회색 상자다.
  card: {
    padding: normalize(18),
    borderRadius: normalize(20),
    backgroundColor: '#FFFFFF',
  },
  innerEmpty: {
    borderWidth: 0,
    paddingVertical: normalize(28),
  },
  state: {
    flexGrow: 1,
    paddingBottom: normalize(48),
  },
  loadMoreButton: {
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: normalize(8),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  loadMoreText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },

  planBarHidden: {
    backgroundColor: 'transparent',
  },

  footprintList: {
    gap: normalize(12),
    marginTop: normalize(14),
  },
  footprintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
  },
  footprintMarker: {
    width: normalize(10),
    height: normalize(10),
    borderRadius: 9999,
    backgroundColor: '#F0F4FF',
    borderWidth: 3,
    borderColor: '#1344FF',
  },
  footprintText: {
    flex: 1,
  },
  footprintName: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  footprintDate: {
    marginTop: normalize(2),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#666666',
  },

  activityRow: {
    gap: normalize(4),
    paddingVertical: normalize(16),
  },
  rowLine: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  category: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#1344FF',
    fontVariant: ['tabular-nums'],
  },
  date: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
  },
  rowTitle: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    lineHeight: normalize(22),
    letterSpacing: -0.3,
    color: '#1A1A1A',
  },
  commentPost: {
    flexShrink: 1,
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  commentText: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Medium',
    color: '#1A1A1A',
  },
});
