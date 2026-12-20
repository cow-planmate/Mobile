import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import CircleCheck from 'lucide-react-native/dist/esm/icons/circle-check';
import Clock from 'lucide-react-native/dist/esm/icons/clock';
import { normalize } from '../../../utils/normalize';
import { CommunityPostSummary } from '../types';

interface PostTypeBadgesProps {
  post: CommunityPostSummary;
  category: string;
}

/**
 * 질문 글의 답변 상태. 색만으로 알리지 않도록 아이콘 모양도 다르다 —
 * 완료는 체크 원(초록), 대기는 시계(주황). 질문 게시판에서만 보인다.
 */
export default function PostTypeBadges({
  post,
  category,
}: PostTypeBadgesProps) {
  if (category !== 'qna') {
    return null;
  }

  const answered = !!post.isAnswered;
  const color = answered ? '#15803D' : '#B45309';
  const Icon = answered ? CircleCheck : Clock;
  const label = answered ? '답변완료' : '답변대기';

  return (
    <View style={styles.status} accessible accessibilityLabel={label}>
      <Icon size={normalize(15)} color={color} strokeWidth={2.2} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
    flexShrink: 0,
  },
  label: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Bold',
  },
});
