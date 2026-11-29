import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import UserPlusIcon from 'lucide-react-native/dist/esm/icons/user-plus';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import FallbackImage from '../../../components/common/FallbackImage';
import PopupModal from '../../../components/common/PopupModal';
import { Badge } from '../../../components/ui';
import { CHECKLIST_POPUP_HEIGHT } from './checklist/ChecklistSheet.styles';

export interface ParticipantUser {
  uid?: string;
  userNickname?: string;
  userInfo?: { nickname?: string };
  avatarUrl?: string | null;
}

export interface ParticipantsModalProps {
  visible: boolean;
  onClose: () => void;
  users: ParticipantUser[];
  /** 로그인한 사용자의 userId — 목록에서 '나'를 짚을 때 쓴다 */
  currentUserId?: string | null;
  isPlanOwner?: boolean;
  /** 혼자일 때 아래쪽 '친구 초대'를 누르면 불린다. 공유 창을 여는 자리다. */
  onInvite?: () => void;
}

export default function ParticipantsModal({
  visible,
  onClose,
  users,
  currentUserId,
  isPlanOwner = false,
  onInvite,
}: ParticipantsModalProps) {
  // 나 말고 아무도 없으면 빈 자리에 초대 길을 낸다.
  const isAlone = users.length <= 1;

  const isMe = (user: ParticipantUser) =>
    !!currentUserId &&
    String(currentUserId).toLowerCase() ===
      String(user.uid || '').toLowerCase();
  // 나를 맨 위에 둔다. 나머지는 들어온 순서 그대로다.
  const ordered = [
    ...users.filter(user => isMe(user)),
    ...users.filter(user => !isMe(user)),
  ];

  return (
    <PopupModal
      visible={visible}
      // 인원은 도구 줄 아이콘의 숫자와 목록 줄 수가 이미 알려 준다.
      title="현재 편집자"
      onClose={onClose}
      // 혼자일 때 창이 너무 작아져 다른 창과 크기가 달라 보였다. 인원과
      // 상관없이 여행 준비 창과 같은 높이로 고정한다.
      size="fixed"
      fixedHeight={CHECKLIST_POPUP_HEIGHT}
      footer={
        isAlone && onInvite ? (
          <TouchableOpacity
            style={styles.inviteButton}
            onPress={onInvite}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="친구 초대"
          >
            <UserPlusIcon
              size={normalize(18)}
              color={tokens.colors.primary}
              strokeWidth={2}
            />
            <Text style={styles.inviteButtonText}>친구 초대</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {users.length === 0 ? (
          <Text style={styles.empty}>지금 함께 보고 있는 사람이 없어요</Text>
        ) : (
          // 여행 준비 목록과 같은 모양. 상자 하나에 줄은 선으로 나눈다.
          <View style={styles.box}>
            {ordered.map((user, idx) => {
              const name =
                user.userNickname || user.userInfo?.nickname || '사용자';
              const me = isMe(user);

              return (
                <View
                  key={user.uid || `user-${idx}`}
                  style={[styles.row, idx > 0 && styles.rowDivided]}
                >
                  <FallbackImage
                    uri={user.avatarUrl}
                    style={styles.avatar}
                    fallback={
                      <View style={[styles.avatar, styles.avatarEmpty]}>
                        <Text style={styles.avatarText}>
                          {name.charAt(0) || '?'}
                        </Text>
                      </View>
                    }
                  />
                  {/* '지금 보고 있어요'는 제목이 이미 말해서 뺐다. 나·소유자는 배지로. */}
                  <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>
                      {name}
                    </Text>
                    {me && <Badge label="나" tone="primary" />}
                    {me && isPlanOwner && (
                      <Badge label="소유자" tone="neutral" />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
        {isAlone && (
          <Text style={styles.aloneHint}>
            링크를 보내면 친구와 같이 일정을 고칠 수 있어요
          </Text>
        )}
      </ScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(4),
  },
  box: {
    borderWidth: 1,
    borderColor: tokens.colors.border,
    borderRadius: normalize(12),
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    minHeight: normalize(56),
    paddingHorizontal: normalize(12),
    paddingVertical: normalize(10),
  },
  rowDivided: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.border,
  },
  avatar: {
    width: normalize(36),
    height: normalize(36),
    borderRadius: normalize(18),
  },
  avatarEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.pageGround,
  },
  avatarText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.textTertiary,
  },
  info: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
  },
  name: {
    flexShrink: 1,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
  empty: {
    paddingVertical: normalize(36),
    textAlign: 'center',
    fontSize: normalize(13),
    fontFamily: tokens.fontFamily.medium,
    color: tokens.colors.textTertiary,
  },
  aloneHint: {
    paddingTop: normalize(28),
    textAlign: 'center',
    fontSize: normalize(tokens.fontSize.s),
    lineHeight: normalize(20),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.textSecondary,
  },
  // 편집 화면의 '편집' 글자 단추와 같은 옅은 파랑 면. 완료처럼 보이지 않게
  // 꽉 찬 파랑은 피한다.
  inviteButton: {
    height: normalize(48),
    borderRadius: normalize(12),
    backgroundColor: tokens.tones.primary.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
  },
  inviteButtonText: {
    fontSize: normalize(tokens.fontSize.m),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.primary,
  },
});
