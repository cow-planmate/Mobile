import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { CommunityPostSummary } from '../types';

interface PostTypeBadgesProps {
  post: CommunityPostSummary;
  category: string;
}

export default function PostTypeBadges({
  post,
  category,
}: PostTypeBadgesProps) {
  if (category !== 'qna') {
    return null;
  }

  const tone = tokens.tones[post.isAnswered ? 'success' : 'neutral'];

  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Text style={[styles.label, { color: tone.fg }]}>
        {post.isAnswered ? '답변완료' : '답변대기'}
      </Text>
    </View>
  );
}

// 시안(커뮤니티 A): 높이 22 · 옆 8 · 둥글기 6 · 글자 12 굵게. 제목 위에 한 줄로 놓는다.
const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    height: normalize(22),
    justifyContent: 'center',
    paddingHorizontal: normalize(tokens.spacing.s),
    borderRadius: tokens.radius.s,
  },
  label: {
    fontSize: normalize(tokens.fontSize.xs),
    fontFamily: tokens.fontFamily.bold,
  },
});
