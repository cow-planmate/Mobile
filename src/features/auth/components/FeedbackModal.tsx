import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Spinner } from '../../../components/common/LoadingSpinner';
import Toast from 'react-native-toast-message';
import { showToastAfterClose } from '../../../utils/toast';
import PopupModal from '../../../components/common/PopupModal';
import { FEEDBACK_MAX_LENGTH, submitFeedback } from '../../../api/feedback';
import { getDisplayErrorMessage } from '../../../utils/errorHandler';
import { normalize } from '../../../utils/normalize';
import { useAlert } from '../../../contexts/AlertContext';

type FeedbackModalProps = {
  visible: boolean;
  onClose: () => void;
};

export default function FeedbackModal({
  visible,
  onClose,
}: FeedbackModalProps) {
  const { showAlert } = useAlert();
  const [content, setContent] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (visible) {
      setContent('');
      setIsSending(false);
    }
  }, [visible]);

  const canSend = content.trim().length > 0 && !isSending;

  // 실패하면 닫지 않는다. 길게 적은 내용이 사라지면 다시 쓸 마음이 안 든다.
  const handleSend = async () => {
    if (!canSend) return;
    setIsSending(true);
    try {
      await submitFeedback(content);
      showToastAfterClose({
        type: 'success',
        text1: '의견을 보냈어요. 고마워요!',
        position: 'top',
        visibilityTime: 2500,
      });
      onClose();
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: '의견을 보내지 못했어요',
        text2: getDisplayErrorMessage(e, '잠시 후 다시 시도해 주세요'),
        position: 'top',
        visibilityTime: 2500,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleClose = () => {
    if (isSending) return;
    if (!content.trim()) {
      onClose();
      return;
    }
    showAlert({
      title: '보내지 않고 닫을까요?',
      message: '적은 내용은 사라져요.',
      buttons: [
        { text: '계속 쓰기', style: 'cancel' },
        { text: '닫기', style: 'destructive', onPress: onClose },
      ],
    });
  };

  return (
    <PopupModal
      visible={visible}
      accessibilityLabel="의견 보내기"
      compactHeader
      avoidKeyboard
      footerDivider
      onClose={handleClose}
      footer={
        <TouchableOpacity
          style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="의견 보내기"
          accessibilityState={{ disabled: !canSend }}
        >
          {isSending ? (
            <Spinner color={'#4B5563'} trackColor={'#D1D5DB'} />
          ) : (
            <Text
              style={[
                styles.sendButtonText,
                !canSend && styles.sendButtonTextDisabled,
              ]}
            >
              보내기
            </Text>
          )}
        </TouchableOpacity>
      }
    >
      <View style={styles.group}>
        <Text style={styles.label}>의견</Text>
        <TextInput
          style={styles.input}
          value={content}
          onChangeText={setContent}
          placeholder={'불편한 점이나\n개선 아이디어를 적어주세요'}
          placeholderTextColor={'#6B7280'}
          multiline
          textAlignVertical="top"
          maxLength={FEEDBACK_MAX_LENGTH}
          editable={!isSending}
          accessibilityLabel="의견 내용"
        />
      </View>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  group: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(18),
  },
  label: {
    marginBottom: normalize(8),
    fontSize: normalize(14),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  input: {
    height: normalize(160),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    paddingHorizontal: normalize(16),
    paddingTop: normalize(14),
    paddingBottom: normalize(14),
    fontSize: normalize(16),
    lineHeight: normalize(24),
    fontFamily: 'Pretendard-Regular',
    color: '#1A1A1A',
  },
  sendButton: {
    height: normalize(56),
    borderRadius: normalize(16),
    backgroundColor: '#1344FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  sendButtonText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  sendButtonTextDisabled: {
    color: '#4B5563',
  },
});
