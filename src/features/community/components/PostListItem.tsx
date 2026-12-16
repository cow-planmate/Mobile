import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Eye from 'lucide-react-native/dist/esm/icons/eye';
import MessageCircle from 'lucide-react-native/dist/esm/icons/message-circle';
import ThumbsUp from 'lucide-react-native/dist/esm/icons/thumbs-up';
import FallbackImage from '../../../components/common/FallbackImage';
import { tokens } from '../../../theme/tokens';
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
 * 조회(눈) · 추천(엄지) · 댓글(말풍선). 글자 라벨 대신 아이콘을 쓰고 큰 숫자는 천·만
 * 단위로 줄여, 사진이 있어 폭이 좁은 글에서도 글쓴이 이름이 잘리지 않게 한다.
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
    color: tokens.colors.textMuted,
    strokeWidth: 2,
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <View style={styles.left}>
        <PostTypeBadges post={item} category={category} />

        <Text style={styles.title} numberOfLines={2}>
          {keepWords(item.title)}
        </Text>

        {/* 점 대신 간격으로 나눈다. 글쓴이 이름만 길면 줄여 쓴다. */}
        <View style={styles.metaRow}>
          <Text style={[styles.meta, styles.author]} numberOfLines={1}>
            {item.author}
          </Text>
          {item.createdAt ? (
            <Text style={styles.meta}>{item.createdAt}</Text>
          ) : null}
          <View
            style={styles.stat}
            accessible
            accessibilityLabel={`조회 ${item.views.toLocaleString()}`}
          >
            <Eye {...iconProps} />
            <Text style={styles.meta}>{formatCount(item.views)}</Text>
          </View>
          <View
            style={styles.stat}
            accessible
            accessibilityLabel={`추천 ${item.likes.toLocaleString()}`}
          >
            <ThumbsUp {...iconProps} />
            <Text style={styles.meta}>{formatCount(item.likes)}</Text>
          </View>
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
    </Pressable>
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
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingVertical: normalize(12),
    backgroundColor: tokens.colors.white,
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(tokens.spacing.m),
    backgroundColor: tokens.colors.border,
  },
  rowPressed: {
    backgroundColor: tokens.colors.surface,
  },
  left: {
    flex: 1,
    minWidth: 0,
    gap: normalize(6),
  },
  title: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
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
    gap: normalize(6),
  },
  meta: {
    flexShrink: 0,
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  author: {
    flexShrink: 1,
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  thumbnail: {
    width: normalize(68),
    height: normalize(68),
    borderRadius: tokens.radius.l,
  },
  thumbnailFallback: {
    backgroundColor: tokens.colors.pageGround,
  },
});
