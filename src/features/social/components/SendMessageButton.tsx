import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Touch from '../../../components/ui/Touch';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Mail from 'lucide-react-native/dist/esm/icons/mail';
import { useAuthStore } from '../../../store/useAuthStore';
import { normalize } from '../../../utils/normalize';
import type { AppStackParamList } from '../../../navigation/types';

interface MessageTarget {
  userId?: string | null;
  author: string;
  authorImage?: string | null;
  authorAvatarHash?: string | null;
  authorDeleted?: boolean;
}

/** 글·댓글 작성자에게 쪽지 — 로그인했고, 내가 아니고, 탈퇴하지 않은 작성자에게만 보인다 */
export default function SendMessageButton({
  target,
  compact = false,
}: {
  target: MessageTarget;
  compact?: boolean;
}) {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const myUserId = useAuthStore(state => state.user?.userId);
  const { userId } = target;
  if (!myUserId || !userId || target.authorDeleted || userId === myUserId)
    return null;

  const open = () =>
    navigation.navigate('Chat', {
      userId,
      nickname: target.author,
      profileImageUrl: target.authorImage ?? null,
      avatarHash: target.authorAvatarHash ?? null,
    });

  return compact ? (
    <Touch
      onPress={open}
      // 글자가 작아 누르는 곳을 댓글 동작 줄 높이만큼 넓힌다.
      hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
      accessibilityRole="button"
      accessibilityLabel={`${target.author}님에게 쪽지 보내기`}
    >
      <Text style={styles.compactText}>쪽지</Text>
    </Touch>
  ) : (
    <Touch
      style={styles.trigger}
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel="작성자에게 쪽지 보내기"
    >
      <Mail size={normalize(22)} color={'#1A1A1A'} strokeWidth={2} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  // 상단바에서 옆의 신고 단추와 같은 48dp 아이콘 단추다
  trigger: {
    width: normalize(48),
    height: normalize(48),
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
});
