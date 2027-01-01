import React, { useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Touch from '../../../components/ui/Touch';
import MessageCircle from 'lucide-react-native/dist/esm/icons/message-circle';
import ThumbsUp from 'lucide-react-native/dist/esm/icons/thumbs-up';
import FallbackImage from '../../../components/common/FallbackImage';
import { normalize } from '../../../utils/normalize';
import { BoardKey } from '../constants/board';
import { CommunityPostSummary } from '../types';
import { formatCount } from '../utils/formatCount';
import { keepWords } from '../../../utils/keepWords';
import PostTypeBadges from './PostTypeBadges';

/**
 * 게시판 글 한 줄.
 *
 * 커뮤니티 목록과 글 상세 아래의 '다른 글'이 같은 줄을 쓴다 — 목록에서 보던
 * 것과 다른 모양이 상세 아래에 또 나오면 같은 게시판으로 읽히지 않는다.
 *
 * 제목은 띄어쓰기에서만 줄이 바뀐다. 제목 아래 정보는 한 줄이다 — 글쓴이 · 등록일 ·
 * 추천(엄지, 질문 게시판은 뺀다) · 댓글(말풍선). 오른쪽 끝에는 질문의 답변 상태만 둔다.
 * 글자 라벨 대신 아이콘을 쓰고 큰 숫자는 천·만 단위로 줄여, 사진이 있어 폭이 좁은
 * 글에서도 글쓴이 이름이 잘리지 않게 한다.
 * 썸네일은 웹과 다르게 사진을 그대로 띄운다 — 여행 글은 사진이 곧 정보라 아이콘으로
 * 바꾸면 목록에서 잃는 게 크다.
 */
const PostListItem = React.memo(function PostListItem({
  item,
  category,
  onPress,
}: {
  item: CommunityPostSummary;
  category: BoardKey;
  onPress: (postId: string) => void;
}) {
  const handlePress = useCallback(
    () => onPress(String(item.id)),
    [onPress, item.id],
  );

  const iconProps = {
    size: normalize(13),
    color: '#646B78',
    strokeWidth: 2,
  };

  return (
    <Touch
      style={styles.row}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={[item.title, item.author, item.createdAt]
        .filter(Boolean)
        .join(', ')}
    >
      <View style={styles.left}>
        <Text style={styles.title} numberOfLines={2}>
          {keepWords(item.title)}
        </Text>

        {/* 점 대신 간격으로 나눈다. 글쓴이 이름만 길면 줄여 쓴다. */}
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            <Text style={[styles.meta, styles.author]} numberOfLines={1}>
              {item.author}
            </Text>
            {item.createdAt ? (
              <Text style={styles.meta}>{item.createdAt}</Text>
            ) : null}
            {category !== 'qna' ? (
              <View
                style={styles.stat}
                accessible
                accessibilityLabel={`추천 ${item.likes.toLocaleString()}`}
              >
                <ThumbsUp {...iconProps} />
                <Text style={styles.meta}>{formatCount(item.likes)}</Text>
              </View>
            ) : null}
            {item.comments > 0 ? (
              <View
                style={styles.stat}
                accessible
                accessibilityLabel={`댓글 ${item.comments}개`}
              >
                <MessageCircle {...iconProps} />
                <Text style={styles.meta}>{formatCount(item.comments)}</Text>
              </View>
            ) : null}
          </View>
          <PostTypeBadges post={item} category={category} />
        </View>
      </View>

      {item.image ? (
        <FallbackImage
          uri={item.image}
          style={styles.thumbnail}
          fallback={
            <View style={[styles.thumbnail, styles.thumbnailFallback]} />
          }
        />
      ) : null}
    </Touch>
  );
});

export const PostListDivider = () => <View style={styles.divider} />;

export default PostListItem;

// 글 사이는 양옆 16을 들인 1px 선으로 나눈다. 글자는 16 / 12 두 단계, 줄 높이는 88 이상.
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(14),
    minHeight: normalize(88),
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(12),
    backgroundColor: '#FFFFFF',
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(16),
    backgroundColor: '#E5E7EB',
  },
  left: {
    flex: 1,
    minWidth: 0,
    gap: normalize(6),
  },
  title: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
    lineHeight: normalize(22),
    letterSpacing: -0.3,
  },
  // 조회·추천·댓글. 파랑은 글쓰기 단추에만 쓰므로 회색 아이콘과 숫자로 둔다.
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(3),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    minHeight: normalize(22),
  },
  metaLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  meta: {
    flexShrink: 0,
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
    fontVariant: ['tabular-nums'],
  },
  author: {
    flexShrink: 1,
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  thumbnail: {
    width: normalize(68),
    height: normalize(68),
    borderRadius: 12,
  },
  thumbnailFallback: {
    backgroundColor: '#F1F3F5',
  },
});
