import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import PopupModal from './PopupModal';
import { normalize } from '../../utils/normalize';
import { tokens } from '../../theme/tokens';
import {
  CollaborationRequestType,
  describeCollaborationRequest,
} from '../../utils/collaborationRequest';

export interface Invitation {
  requestId: number;
  senderNickname: string;
  planName: string;

  type?: CollaborationRequestType;
}

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
  invitations: Invitation[];
  onAccept: (requestId: number) => void | Promise<void>;
  onReject: (requestId: number) => void | Promise<void>;
}

const NotificationModal = ({
  visible,
  onClose,
  invitations = [],
  onAccept,
  onReject,
}: NotificationModalProps) => {
  const processingRef = useRef(new Set<number>());
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());

  const runAction = async (
    requestId: number,
    action: (id: number) => void | Promise<void>,
  ) => {
    if (processingRef.current.has(requestId)) return;

    processingRef.current.add(requestId);
    setProcessingIds(prev => new Set(prev).add(requestId));
    try {
      const result = action(requestId);
      if (result) await result;
    } finally {
      processingRef.current.delete(requestId);
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(requestId);
        return next;
      });
    }
  };

  return (
    <PopupModal
      visible={visible}
      title="알림"
      onClose={onClose}
      // 이 창의 주된 동작은 목록의 수락·거절이다. 아래 단추는 닫기일 뿐이라
      // 파란 면이 아닌 회색 면으로 두어 수락과 무게로 다투지 않게 한다.
      footer={
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="알림 닫기"
        >
          <Text style={styles.closeText}>확인</Text>
        </TouchableOpacity>
      }
    >
      {invitations.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>새로운 알림이 없어요.</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {invitations.map((invite, idx) => {
            const busy = processingIds.has(invite.requestId);
            return (
              <View
                key={invite.requestId}
                style={[styles.item, idx > 0 && styles.itemDivided]}
              >
                <Text style={styles.inviteText}>
                  <Text style={styles.highlight}>{invite.senderNickname}</Text>
                  님이 <Text style={styles.highlight}>{invite.planName}</Text>{' '}
                  {describeCollaborationRequest(invite.type)}
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.button, styles.reject]}
                    onPress={() => runAction(invite.requestId, onReject)}
                    disabled={busy}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: busy }}
                    accessibilityLabel={`${invite.senderNickname}님의 요청 거절`}
                  >
                    <Text style={styles.rejectText}>거절</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.accept]}
                    onPress={() => runAction(invite.requestId, onAccept)}
                    disabled={busy}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: busy }}
                    accessibilityLabel={`${invite.senderNickname}님의 요청 수락`}
                  >
                    <Text style={styles.acceptText}>수락</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </PopupModal>
  );
};

export default React.memo(NotificationModal);

const styles = StyleSheet.create({
  closeButton: {
    height: normalize(52),
    borderRadius: normalize(12),
    backgroundColor: tokens.colors.pageGround,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: normalize(17),
    fontFamily: tokens.fontFamily.bold,
    letterSpacing: -0.3,
    color: tokens.colors.text,
  },
  list: {
    paddingHorizontal: normalize(16),
    paddingTop: normalize(4),
    paddingBottom: normalize(18),
    gap: normalize(8),
  },
  empty: {
    paddingVertical: normalize(48),
    alignItems: 'center',
  },
  emptyText: {
    fontSize: normalize(15),
    fontFamily: tokens.fontFamily.medium,
    color: '#6B7280',
  },
  // 시안: 알림 한 건이 연한 회색 상자 하나.
  item: {
    padding: normalize(14),
    borderRadius: normalize(14),
    backgroundColor: '#F8F9FA',
  },
  itemDivided: {},
  inviteText: {
    fontSize: normalize(15),
    lineHeight: normalize(22),
    fontFamily: tokens.fontFamily.regular,
    color: tokens.colors.text,
  },
  highlight: {
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
  },
  // 같은 요청에 대한 두 동작은 같은 크기로 나란히 둔다.
  actions: {
    marginTop: normalize(10),
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: normalize(8),
  },
  button: {
    height: normalize(40),
    paddingHorizontal: normalize(16),
    borderRadius: normalize(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  accept: {
    backgroundColor: tokens.colors.primary,
  },
  acceptText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.white,
  },
  reject: {
    backgroundColor: tokens.colors.white,
  },
  rejectText: {
    fontSize: normalize(14),
    fontFamily: tokens.fontFamily.bold,
    color: '#4B5563',
  },
});
