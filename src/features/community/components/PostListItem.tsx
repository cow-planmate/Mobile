import React, { useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import FallbackImage from '../../../components/common/FallbackImage';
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
  ].filter(Boolean);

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
            <Text style={styles.commentCount}>{` [${item.comments}]`}</Text>
          ) : null}
        </Text>

        {/* 점 대신 간격으로 나눈다. 글쓴이 이름만 길면 줄여 쓴다. */}
        <View style={styles.metaRow}>
          <Text style={[styles.meta, styles.author]} numberOfLines={1}>
            {item.author}
          </Text>
          {meta.map(text => (
            <Text key={text} style={styles.meta}>
              {text}
            </Text>
          ))}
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

// 글 사이는 양옆 16을 들인 연한 선으로 나눈다. 글자는 16 / 12 두 단계, 줄 높이는 92 이상.
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.m),
    minHeight: normalize(92),
    paddingHorizontal: normalize(tokens.spacing.m),
    paddingVertical: normalize(12),
    backgroundColor: tokens.colors.white,
  },
  divider: {
    height: 1,
    marginHorizontal: normalize(tokens.spacing.m),
    backgroundColor: tokens.colors.borderLight,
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
  // 제목 뒤 댓글 수. 파랑은 글쓰기 단추에만 쓰므로 회색 대괄호 숫자로 둔다.
  commentCount: {
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(tokens.spacing.s),
    marginTop: normalize(6),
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
    width: normalize(72),
    height: normalize(72),
    borderRadius: tokens.radius.m,
  },
  thumbnailFallback: {
    backgroundColor: tokens.colors.pageGround,
  },
});
