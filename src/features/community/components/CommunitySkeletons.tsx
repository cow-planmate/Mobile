import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Bone, Skeleton } from '../../../components/ui';
import { normalize } from '../../../utils/normalize';

const POST_ROWS = 6;
const FEED_CARDS = 3;
const COMMENT_WIDTHS = ['78%', '60%', '88%'] as const;
const BODY_LINES = [100, 96, 100, 72, 90, 48] as const;

/** 게시판 목록의 글 한 줄 모양. 제목, 글쓴이 줄 순이고 일부 글은 오른쪽에 사진이 붙는다. */
export function PostListSkeleton({ delayMs }: { delayMs?: number }) {
  return (
    <Skeleton label="게시글을 불러오는 중" delayMs={delayMs}>
      {Array.from({ length: POST_ROWS }, (_, index) => (
        <View key={index}>
          {index > 0 && <View style={styles.postDivider} />}
          <View style={styles.postRow}>
            <View style={styles.postLeft}>
              {/* 실제 글 줄과 같은 줄 높이(제목 22, 정보 22) 안에 막대를 가운데로 둔다. */}
              <View style={styles.postTitleLine}>
                <Bone width={index % 2 === 0 ? '78%' : '52%'} height={16} />
              </View>
              <View style={styles.postMetaLine}>
                <Bone width={36} height={11} />
                <Bone width={64} height={11} />
                <Bone width={28} height={11} />
              </View>
            </View>
            {/* 사진이 있는 글과 없는 글이 섞이는 목록이라 가끔만 둔다. */}
            {index % 3 === 1 && <Bone width={68} height={68} radius={12} />}
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

/** 여행기 목록의 카드 모양. 목록 보기는 글자 뒤에 사진, 격자 보기는 큰 사진 아래 글자다. */
export function FeedListSkeleton({
  isGrid = false,
  delayMs,
}: {
  isGrid?: boolean;
  /** 뼈대를 그리기 전에 기다리는 시간. 비우면 기본 기준 시간을 쓴다. */
  delayMs?: number;
}) {
  if (!isGrid) {
    return <FeedCardSkeleton delayMs={delayMs} />;
  }
  return (
    <Skeleton label="여행기를 불러오는 중" delayMs={delayMs}>
      {Array.from({ length: FEED_CARDS }, (_, index) => (
        <View key={index} style={styles.feedCard}>
          {isGrid ? (
            <>
              <Bone
                width="100%"
                height={0}
                radius={10}
                style={styles.feedHero}
              />
              <View style={styles.feedBody}>
                <Bone width={60} height={10} />
                <Bone width="86%" height={17} />
                <Bone width="95%" height={11} />
              </View>
            </>
          ) : (
            <View style={styles.feedRow}>
              <View style={styles.feedColumn}>
                <Bone width={60} height={10} />
                <Bone width="94%" height={16} />
                <Bone width="70%" height={16} />
                <Bone width="88%" height={11} />
                <Bone width="55%" height={11} />
              </View>
              <Bone width={92} height={69} radius={8} />
            </View>
          )}
          <Bone width="95%" height={11} style={styles.feedRoute} />
          <View style={styles.byline}>
            <View style={styles.inline}>
              <Bone width={18} height={18} radius={9} />
              <Bone width={140} height={11} />
            </View>
            <Bone width={60} height={11} />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

/** 댓글 줄 모양. 프로필 사진, 이름, 내용, 답글 달기 자리 순이다. */
export function CommentListSkeleton() {
  return (
    <Skeleton label="댓글을 불러오는 중" delayMs={0}>
      {COMMENT_WIDTHS.map(width => (
        <View key={width} style={styles.commentRow}>
          <Bone width={32} height={32} radius={16} />
          <View style={styles.commentBody}>
            <Bone width={96} height={14} />
            <Bone width={width} height={16} />
            <Bone width={64} height={12} style={styles.commentAction} />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

/** 게시글·여행기 상세 본문 모양. 종류 표시, 제목, 글쓴이, 본문 줄, 사진 자리 순이다. */
export function DetailSkeleton({ label }: { label: string }) {
  return (
    <Skeleton
      label={label}
      style={styles.detail}
      contentStyle={styles.detailBody}
    >
      <Bone width={36} height={14} />
      <Bone width="96%" height={20} />
      <Bone width="66%" height={20} />
      <View style={styles.author}>
        <Bone width={28} height={28} radius={14} />
        <View style={styles.authorText}>
          <Bone width={80} height={11} />
          <Bone width={120} height={10} />
        </View>
      </View>
      <View style={styles.divider} />
      {BODY_LINES.map((width, index) => (
        <Bone key={index} width={`${width}%`} height={12} />
      ))}
      <Bone width="100%" height={180} radius={10} />
    </Skeleton>
  );
}

/** 제목과 글쓴이는 이미 보이고 본문만 기다릴 때의 본문 자리. */
export function DetailBodySkeleton({ label }: { label: string }) {
  return (
    <Skeleton
      label={label}
      delayMs={0}
      style={styles.detailText}
      contentStyle={styles.detailBody}
    >
      {BODY_LINES.map((width, index) => (
        <Bone key={index} width={`${width}%`} height={14} />
      ))}
    </Skeleton>
  );
}

/** 여행기 카드 모양. 위에 사진 자리, 아래에 제목·설명·코스 줄과 작성자 줄이 있다. */
function FeedCardSkeleton({ delayMs }: { delayMs?: number }) {
  return (
    <Skeleton label="여행기를 불러오는 중" delayMs={delayMs}>
      {Array.from({ length: FEED_CARDS }, (_, index) => (
        <View key={index} style={styles.card}>
          {/* 사진 자리는 회색 바탕(#F1F3F5)과 같은 색이면 사라져 보여서 실제 카드의 사진 자리 색을 쓴다. */}
          <View style={styles.cardPhoto} />
          {/* 실제 카드와 같은 줄 높이로 쌓는다: 제목 2줄(25), 설명 2줄(21), 코스 1줄(20), 작성자 줄(28). */}
          <View style={styles.cardBody}>
            <View style={styles.titleLine}>
              <Bone width="88%" height={18} />
            </View>
            <View style={styles.titleLine}>
              <Bone width="62%" height={18} />
            </View>
            <View style={styles.cardDescLines}>
              <View style={styles.descLine}>
                <Bone width="94%" height={13} />
              </View>
              <View style={styles.descLine}>
                <Bone width="52%" height={13} />
              </View>
            </View>
            <View style={styles.routeLine}>
              <Bone width="70%" height={13} />
            </View>
            <View style={styles.cardByline}>
              <Bone width={22} height={22} radius={11} />
              <Bone width={56} height={12} />
              <View style={styles.spacer} />
              <Bone width={64} height={28} radius={14} />
            </View>
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: normalize(16),
    marginBottom: normalize(12),
    borderRadius: normalize(24),
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  cardPhoto: {
    height: normalize(180),
    backgroundColor: '#E5E7EB',
  },
  cardBody: {
    padding: normalize(16),
  },
  titleLine: {
    height: normalize(25),
    justifyContent: 'center',
  },
  cardDescLines: {
    marginTop: normalize(8),
  },
  descLine: {
    height: normalize(21),
    justifyContent: 'center',
  },
  routeLine: {
    height: normalize(20),
    marginTop: normalize(16),
    justifyContent: 'center',
  },
  cardByline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginTop: normalize(12),
    paddingTop: normalize(12),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  spacer: {
    flex: 1,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  // 실제 글 줄(PostListItem)과 같은 치수: 높이 88 이상, 위아래 12, 옆 16, 사진과 간격 14.
  postRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
    minHeight: normalize(88),
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  postLeft: {
    flex: 1,
    gap: normalize(6),
  },
  postTitleLine: {
    height: normalize(22),
    justifyContent: 'center',
  },
  postMetaLine: {
    height: normalize(22),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  postDivider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: '#E5E7EB',
  },
  feedCard: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(15),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  feedRow: {
    flexDirection: 'row',
    gap: normalize(12),
  },
  feedColumn: {
    flex: 1,
    gap: normalize(7),
  },
  feedHero: {
    height: undefined,
    aspectRatio: 16 / 9,
  },
  feedBody: {
    marginTop: normalize(11),
    gap: normalize(7),
  },
  feedRoute: {
    marginTop: normalize(10),
  },
  byline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(8),
    marginTop: normalize(11),
  },
  commentRow: {
    flexDirection: 'row',
    gap: normalize(10),
    paddingTop: normalize(10),
    paddingBottom: normalize(20),
  },
  commentBody: {
    flex: 1,
    gap: normalize(8),
    paddingTop: normalize(3),
  },
  commentAction: {
    marginTop: normalize(4),
  },
  detail: {
    flex: 1,
    padding: normalize(16),
    backgroundColor: '#FFFFFF',
  },
  detailText: {
    padding: normalize(16),
  },
  detailBody: {
    gap: normalize(10),
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    marginTop: normalize(4),
  },
  authorText: {
    gap: normalize(5),
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: normalize(14),
  },
});
