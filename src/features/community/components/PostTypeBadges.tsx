import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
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

  const tone = {
    neutral: {
      bg: '#F3F4F6',
      fg: '#6B7280',
    },
    primary: {
      bg: '#EFF6FF',
      fg: '#1344FF',
    },
    hot: {
      bg: '#FEF2F2',
      fg: '#DC2626',
    },
    success: {
      bg: '#F0FDF4',
      fg: '#15803D',
    },
    warning: {
      bg: '#FFFBEB',
      fg: '#B45309',
    },
    danger: {
      bg: '#FEF2F2',
      fg: '#DC2626',
    },
    place: {
      bg: '#ECFDF5',
      fg: '#047857',
    },
    rating: {
      bg: '#FEFCE8',
      fg: '#A16207',
    },
    custom: {
      bg: '#F5F3FF',
      fg: '#6D28D9',
    },
  }[post.isAnswered ? 'success' : 'neutral'];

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
    paddingHorizontal: normalize(8),
    borderRadius: 6,
  },
  label: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
  },
});
