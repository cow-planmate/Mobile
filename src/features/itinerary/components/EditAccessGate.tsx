import React, { useCallback, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import LockKeyhole from 'lucide-react-native/dist/esm/icons/lock-keyhole';
import { normalize } from '../../../utils/normalize';
import { requestEditAccess } from '../../../api/trips';
import { parseBackendError } from '../../../utils/errorHandler';

export type EditAccessRequestStatus = 'idle' | 'sending' | 'sent' | 'failed';

const ALREADY_MEMBER_CODE = 'COLLAB_002';
const DUPLICATE_PENDING_CODE = 'COLLAB_003';

export interface EditAccessGateProps {
  visible: boolean;
  planId: string | null;
  onGoBack: () => void;

  /** 서버가 "이미 멤버"라고 답할 때 — 화면이 들고 있던 목록이 낡았다는 신호. */
  onStaleMembership?: () => void;
}

export default function EditAccessGate({
  visible,
  planId,
  onGoBack,
  onStaleMembership,
}: EditAccessGateProps) {
  const [status, setStatus] = useState<EditAccessRequestStatus>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const handleRequest = useCallback(async () => {
    if (!planId || status === 'sending' || status === 'sent') return;

    setStatus('sending');
    setNotice(null);

    try {
      await requestEditAccess(planId);
      setStatus('sent');
      setNotice('요청을 보냈어요. 소유자가 수락하면 편집할 수 있어요.');
    } catch (error) {
      const { code, message } = parseBackendError(error);

      // 이미 멤버인데 막혔다면 들고 있던 목록이 낡은 것이다 — 갱신하면 이 화면이 걷힌다.
      if (code === ALREADY_MEMBER_CODE) {
        setStatus('idle');
        setNotice(null);
        onStaleMembership?.();
        return;
      }

      if (code === DUPLICATE_PENDING_CODE) {
        setStatus('sent');
        setNotice('이미 보낸 요청이 처리를 기다리고 있어요.');
        return;
      }

      setStatus('failed');
      setNotice(message);
    }
  }, [planId, status, onStaleMembership]);

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onGoBack}
    >
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <LockKeyhole
            size={normalize(28)}
            color={'#1344FF'}
            strokeWidth={1.5}
          />
        </View>

        <Text style={styles.title}>편집 권한이 없어요</Text>
        <Text style={styles.description}>
          소유자에게 권한을 요청하면 수락된 뒤부터 함께 편집할 수 있어요.
        </Text>

        {notice ? (
          <Text
            style={[styles.notice, status === 'failed' && styles.noticeError]}
          >
            {notice}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              (status === 'sending' || status === 'sent') &&
                styles.buttonDisabled,
            ]}
            onPress={handleRequest}
            disabled={status === 'sending' || status === 'sent' || !planId}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{
              disabled: status === 'sending' || status === 'sent' || !planId,
            }}
          >
            <Text
              style={[
                styles.primaryButtonText,
                (status === 'sending' || status === 'sent') &&
                  styles.buttonTextDisabled,
              ]}
            >
              {status === 'sending'
                ? '요청하는 중…'
                : status === 'sent'
                ? '요청 완료'
                : '편집 권한 요청하기'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onGoBack}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>돌아가기</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    paddingHorizontal: normalize(24),
    backgroundColor: '#FFFFFF',
  },
  iconCircle: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F4FF',
    marginBottom: normalize(4),
  },
  title: {
    fontSize: normalize(18),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  description: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Regular',
    color: '#666666',
    textAlign: 'center',
    lineHeight: normalize(20),
  },
  notice: {
    marginTop: normalize(4),
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Medium',
    color: '#1344FF',
    textAlign: 'center',
  },
  noticeError: {
    color: '#DC2626',
  },
  actions: {
    alignSelf: 'stretch',
    gap: normalize(8),
    marginTop: normalize(24),
  },
  primaryButton: {
    paddingVertical: normalize(14),
    borderRadius: 12,
    backgroundColor: '#1344FF',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  buttonTextDisabled: {
    color: '#6B7280',
  },
  primaryButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: normalize(14),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-SemiBold',
    color: '#666666',
  },
});
