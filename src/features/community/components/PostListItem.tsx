import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import FallbackImage from '../../../components/common/FallbackImage';
import UserAvatar from './UserAvatar';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { BoardKey } from '../constants/board';
import { CommunityPostSummary } from '../types';
import PostTypeBadges from './PostTypeBadges';

/**
 * 게시판 글 한 줄.
 *
 * 커뮤니티 목록과 글 상세 아래의 '다른 글'이 같은 줄을 쓴다 — 목록에서 보던
 * 것과 다른 모양이 상세 아래에 또 나오면 같은 게시판으로 읽히지 않는다.
 *
 * 구성은 웹 PostListItem의 좁은 화면 갈래(sm:hidden)를 따른다 — 제목 뒤에 댓글 수,
 * 그 아래 한 줄에 글쓴이 · 등록일 · 조회 · 추천. 썸네일만 웹과 다르게 사진을 그대로
 * 띄운다 — 여행 글은 사진이 곧 정보라 아이콘으로 바꾸면 목록에서 잃는 게 크다.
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

  const meta = [
    item.createdAt,
    `조회 ${item.views.toLocaleString()}`,
    `추천 ${item.likes.toLocaleString()}`,
  ]
    .filter(Boolean)
    .join(' · ');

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
          {item.title}
          {item.comments > 0 ? (
            <Text style={styles.commentCount}>{` ${item.comments}`}</Text>
          ) : null}
        </Text>

        <View style={styles.metaRow}>
          <UserAvatar
            name={item.author}
            imageUrl={item.authorImage}
            avatarHash={item.authorAvatarHash}
            size={normalize(20)}
          />
          <Text style={styles.meta} numberOfLines={1}>
            <Text style={styles.author}>{item.author}</Text>
            {` · ${meta}`}
          </Text>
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

export default PostListItem;

// 행 사이 선 없이 여백으로만 나눈다. 글자는 16 / 12 두 단계.
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: normalize(12),
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingVertical: normalize(tokens.spacing.m),
    backgroundColor: tokens.colors.white,
  },
  rowPressed: {
    backgroundColor: tokens.colors.surface,
  },
  left: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
    lineHeight: normalize(22),
    letterSpacing: -0.3,
  },
  // 제목 뒤 댓글 수. 파랑은 글쓰기 단추에만 쓰므로 회색 숫자로 둔다.
  commentCount: {
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginTop: normalize(tokens.spacing.s),
  },
  meta: {
    flex: 1,
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  author: {
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textLabel,
  },
  thumbnail: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: tokens.radius.m,
  },
  thumbnailFallback: {
    backgroundColor: tokens.colors.pageGround,
  },
});
