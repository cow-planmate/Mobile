import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import UserPlusIcon from 'lucide-react-native/dist/esm/icons/user-plus';
import { normalize } from '../../../utils/normalize';
import { EdgeScrollView } from '../../../components/ui';
import FallbackImage from '../../../components/common/FallbackImage';
import PopupModal from '../../../components/common/PopupModal';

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
  /** 아래쪽 '친구 초대하기'를 누르면 불린다. 공유 창을 여는 자리다. */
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
      accessibilityLabel="지금 접속 중"
      onClose={onClose}
      compactHeader
      // 인원과 상관없이 같은 높이로 둔다. 사람이 많으면 목록만 스크롤된다.
      size="fixed"
      fixedHeight={PARTICIPANTS_SHEET_HEIGHT}
      footerDivider={!!onInvite}
      footer={
        onInvite ? (
          <TouchableOpacity
            style={[styles.inviteButton, !isAlone && styles.inviteButtonQuiet]}
            onPress={onInvite}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="친구 초대하기"
          >
            <UserPlusIcon
              size={normalize(21)}
              color={isAlone ? '#FFFFFF' : '#1A1A1A'}
              strokeWidth={1.8}
            />
            <Text
              style={[
                styles.inviteButtonText,
                !isAlone && styles.inviteButtonTextQuiet,
              ]}
            >
              친구 초대하기
            </Text>
          </TouchableOpacity>
        ) : null
      }
    >
      <Text style={styles.heading} accessibilityRole="header">
        지금 접속 중 <Text style={styles.headingCount}>{users.length}명</Text>
      </Text>
      <EdgeScrollView
        frameStyle={styles.listFrame}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {ordered.map((user, idx) => {
          const name = user.userNickname || user.userInfo?.nickname || '사용자';
          const me = isMe(user);

          return (
            <View
              key={user.uid || `user-${idx}`}
              style={[
                styles.row,
                (isAlone || idx < ordered.length - 1) && styles.rowDivided,
              ]}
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
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                {me && (
                  <View style={[styles.badge, styles.badgeMe]}>
                    <Text style={[styles.badgeText, styles.badgeTextMe]}>
                      나
                    </Text>
                  </View>
                )}
                {me && isPlanOwner && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>소유자</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
        {isAlone && (
          <View style={styles.alone}>
            <Text style={styles.aloneTitle}>지금은 혼자 보고 있어요</Text>
            <Text style={styles.aloneHint}>친구가 들어오면 여기에 보여요.</Text>
          </View>
        )}
      </EdgeScrollView>
    </PopupModal>
  );
}

const PARTICIPANTS_SHEET_HEIGHT = normalize(392);

const styles = StyleSheet.create({
  heading: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(16),
    paddingBottom: normalize(4),
    fontSize: normalize(16),
    lineHeight: normalize(22),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  headingCount: {
    fontSize: normalize(13),
    fontFamily: 'Pretendard-Medium',
    color: '#6B7280',
  },
  listFrame: { flex: 1 },
  list: {
    flexGrow: 1,
    paddingHorizontal: normalize(16),
  },
  row: {
    height: normalize(64),
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(12),
  },
  rowDivided: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  avatar: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: normalize(20),
  },
  avatarEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5E7EB',
  },
  avatarText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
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
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  badge: {
    height: normalize(22),
    justifyContent: 'center',
    paddingHorizontal: normalize(8),
    borderRadius: normalize(6),
    backgroundColor: '#E5E7EB',
  },
  badgeMe: { backgroundColor: '#F0F4FF' },
  badgeText: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#4B5563',
  },
  badgeTextMe: { color: '#1344FF' },
  alone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
    paddingHorizontal: normalize(8),
  },
  aloneTitle: {
    textAlign: 'center',
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Bold',
    color: '#666666',
  },
  aloneHint: {
    textAlign: 'center',
    fontSize: normalize(12),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  inviteButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(6),
  },
  // 함께 보는 사람이 있으면 초대는 급한 일이 아니므로 회색으로 둔다.
  inviteButtonQuiet: { backgroundColor: '#F1F3F5' },
  inviteButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  inviteButtonTextQuiet: { color: '#1A1A1A' },
});
