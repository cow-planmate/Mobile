import React, { useCallback, useEffect, useState } from 'react';
import {
  DeviceEventEmitter,
  Modal,
  View,
  Text,
  StyleSheet,
} from 'react-native';
import Touch from '../../../components/ui/Touch';
import Check from 'lucide-react-native/dist/esm/icons/check';
import CircleAlert from 'lucide-react-native/dist/esm/icons/circle-alert';
import LockKeyhole from 'lucide-react-native/dist/esm/icons/lock-keyhole';
import AppToast from '../../../components/common/AppToast';
import { Spinner } from '../../../components/common/LoadingSpinner';
import { useScreenInsets } from '../../../hooks/useScreenInsets';
import { REQUEST_REJECTED_EVENT } from '../../../utils/collaborationRequest';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { requestEditAccess } from '../../../api/trips';
import { parseBackendError } from '../../../utils/errorHandler';

export type EditAccessRequestStatus = 'idle' | 'sending' | 'sent' | 'failed';

const ALREADY_MEMBER_CODE = 'COLLAB_002';
const DUPLICATE_PENDING_CODE = 'COLLAB_003';

const GUIDE =
  '소유자에게 권한을 요청하면 수락된 뒤부터 함께 편집할 수 있어요.';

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
  const screenInsets = useScreenInsets();
  const [status, setStatus] = useState<EditAccessRequestStatus>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  // 수락돼 걷혔다가 권한을 다시 잃으면 새로 요청할 수 있어야 한다.
  useEffect(() => {
    if (visible) return;
    setStatus('idle');
    setNotice(null);
  }, [visible]);

  // 거절되면 다시 요청할 수 있게 한다. 어느 일정의 답인지는 서버가 알려 주지 않는다.
  // 다른 일정의 거절이었다면 다시 눌렀을 때 이미 보낸 요청이라고 안내된다.
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      REQUEST_REJECTED_EVENT,
      () => {
        setStatus(current => (current === 'sent' ? 'idle' : current));
        setNotice(null);
      },
    );
    return () => subscription.remove();
  }, []);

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

  const isLocked = status === 'sending' || status === 'sent';
  const isFailed = status === 'failed';
  const NoticeIcon = isFailed ? CircleAlert : Check;

  return (
    <Modal
      visible={visible}
      transparent={false}
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onGoBack}
    >
      <View style={[styles.container, screenInsets]}>
        <View style={styles.body}>
          <View style={styles.iconCircle}>
            <LockKeyhole
              size={normalize(28)}
              color={'#1344FF'}
              strokeWidth={1.5}
            />
          </View>

          <Text style={styles.title} accessibilityRole="header">
            편집 권한이 없어요
          </Text>
          <Text style={styles.description} accessibilityLabel={GUIDE}>
            {keepWords(GUIDE)}
          </Text>

          {notice ? (
            <View style={styles.noticeRow} accessibilityLiveRegion="polite">
              <NoticeIcon
                size={normalize(16)}
                color={isFailed ? '#CF2020' : '#1344FF'}
                strokeWidth={2}
              />
              <Text
                style={[styles.notice, isFailed && styles.noticeError]}
                accessibilityLabel={notice}
              >
                {keepWords(notice)}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Touch
            big
            style={[
              styles.button,
              styles.primaryButton,
              isLocked && styles.buttonDisabled,
            ]}
            onPress={handleRequest}
            disabled={isLocked || !planId}
            accessibilityRole="button"
            accessibilityState={{
              disabled: isLocked || !planId,
              busy: status === 'sending',
            }}
          >
            {status === 'sending' && <Spinner color="#4B5563" trackColor="#D1D5DB" />}
            <Text
              style={[
                styles.buttonText,
                styles.primaryButtonText,
                isLocked && styles.buttonTextDisabled,
              ]}
            >
              {status === 'sending'
                ? '요청 중…'
                : status === 'sent'
                ? '요청 완료'
                : '편집 권한 요청하기'}
            </Text>
          </Touch>

          <Touch
            style={[styles.button, styles.secondaryButton]}
            onPress={onGoBack}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>돌아가기</Text>
          </Touch>
        </View>
        {visible && <AppToast />}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(24),
  },
  iconCircle: {
    width: normalize(64),
    height: normalize(64),
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F4FF',
  },
  title: {
    marginTop: normalize(16),
    fontSize: normalize(20),
    lineHeight: normalize(28),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.4,
    color: '#1A1A1A',
    textAlign: 'center',
  },
  description: {
    marginTop: normalize(6),
    fontSize: normalize(15),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
    textAlign: 'center',
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    marginTop: normalize(12),
  },
  notice: {
    flexShrink: 1,
    fontSize: normalize(13),
    lineHeight: normalize(19),
    fontFamily: 'Pretendard-Medium',
    color: '#1344FF',
  },
  noticeError: {
    color: '#CF2020',
  },
  actions: {
    gap: normalize(8),
    paddingTop: normalize(12),
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    minHeight: normalize(56),
    borderRadius: normalize(16),
  },
  primaryButton: {
    backgroundColor: '#1344FF',
  },
  secondaryButton: {
    backgroundColor: '#F1F3F5',
  },
  buttonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  buttonTextDisabled: {
    color: '#4B5563',
  },
});
