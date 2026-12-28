import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import PopupModal from '../../../components/modals/PopupModal';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { NOTIFICATION_LABELS, NotificationItem } from '../utils/notificationItem';

interface RequestDialogProps {
  visible: boolean;
  /** 닫히는 동안에도 글이 남아 있도록 마지막에 연 요청을 그대로 준다. */
  item: NotificationItem | null;
  /** 이 요청을 처리하는 중이면 누른 쪽. */
  processing?: 'accept' | 'reject';
  /** 다른 요청을 처리하는 중이라 누를 수 없을 때. */
  disabled: boolean;
  onClose: () => void;
  onRespond: (accept: boolean) => void;
}

/** 알림 한 건을 눌렀을 때 뜨는 거절·수락 창. X는 답하지 않고 닫는다. */
export default function RequestDialog({
  visible,
  item,
  processing,
  disabled,
  onClose,
  onRespond,
}: RequestDialogProps) {
  if (!item) return null;
  const title = `${NOTIFICATION_LABELS[item.kind]}${
    item.kind === 'invite' ? '를' : '을'
  } 수락할까요?`;

  const renderButton = (label: string, accept: boolean) => {
    const busy = processing === (accept ? 'accept' : 'reject');
    return (
      <TouchableOpacity
        style={[
          styles.button,
          accept && styles.accept,
          disabled && !busy && styles.dimmed,
          busy && styles.busy,
        ]}
        onPress={() => onRespond(accept)}
        disabled={disabled}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, busy }}
      >
        {busy && <Spinner size="small" color="#6B7280" />}
        <Text
          style={[
            styles.buttonText,
            accept && styles.acceptText,
            busy && styles.busyText,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel={title}
      leading={
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      }
      onClose={onClose}
      footer={
        <View style={styles.actions}>
          {renderButton('거절', false)}
          {renderButton('수락', true)}
        </View>
      }
    >
      <Text style={styles.message}>
        <Text style={styles.strong}>{item.nickname}</Text>
        {item.kind === 'friend' ? (
          keepWords('님이 친구 요청을 보냈어요.')
        ) : (
          <>
            님이 <Text style={styles.strong}>{item.planName}</Text>
            {keepWords(
              item.kind === 'invite'
                ? ' 일정에 초대했어요. 수락하면 편집 화면으로 이동해요.'
                : ' 일정을 함께 편집하고 싶어 해요.',
            )}
          </>
        )}
      </Text>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  title: {
    flex: 1,
    fontSize: normalize(18),
    lineHeight: normalize(26),
    fontFamily: 'Pretendard-Bold',
    letterSpacing: -0.4,
    color: '#1A1A1A',
  },
  message: {
    paddingHorizontal: normalize(20),
    paddingBottom: normalize(12),
    fontSize: normalize(15),
    lineHeight: normalize(23),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  strong: { fontFamily: 'Pretendard-Bold' },
  actions: { flexDirection: 'row', gap: normalize(8) },
  // 확인창과 같은 크기와 모서리.
  button: {
    flex: 1,
    height: normalize(56),
    borderRadius: normalize(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(8),
    backgroundColor: '#F1F3F5',
  },
  accept: { backgroundColor: '#1344FF' },
  dimmed: { opacity: 0.5 },
  busy: { backgroundColor: '#E5E7EB' },
  buttonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  acceptText: { color: '#FFFFFF' },
  busyText: { color: '#6B7280' },
});
