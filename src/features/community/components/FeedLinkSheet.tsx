import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import AlertCircle from 'lucide-react-native/dist/esm/icons/circle-alert';
import PopupModal from '../../../components/modals/PopupModal';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { normalize } from '../../../utils/normalize';
import { normalizeLinkUrl } from '../utils/linkUrl';
import { styles } from './FeedLinkSheet.styles';

interface FeedLinkSheetProps {
  visible: boolean;
  /** 이미 링크가 걸린 글자를 눌렀을 때의 현재 주소. 새로 거는 거면 빈 문자열. */
  initialUrl: string;
  onApply: (url: string) => void;
  /** 걸려 있는 링크를 지운다. 새로 거는 중이면 넘기지 않는다. */
  onRemove?: () => void;
  onClose: () => void;
}

export default function FeedLinkSheet({
  visible,
  initialUrl,
  onApply,
  onRemove,
  onClose,
}: FeedLinkSheetProps) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const canApply = url.trim().length > 0;

  // 열 때마다 이전에 적던 값이 남지 않게 처음 값으로 되돌린다.
  useEffect(() => {
    if (visible) {
      setUrl(initialUrl);
      setError('');
    }
  }, [visible, initialUrl]);

  useDialogFocus(inputRef, visible);

  const handleApply = () => {
    const normalized = normalizeLinkUrl(url);
    if (!normalized) {
      setError('올바른 링크 주소를 입력해 주세요.');
      return;
    }
    onApply(normalized);
  };

  return (
    <PopupModal
      visible={visible}
      title="링크 넣기"
      titleSize="small"
      compactHeader
      onClose={onClose}
      avoidKeyboard
      footerDivider
      footer={
        <View style={styles.footerRow}>
          <Touch
            style={[styles.footerButton, styles.footerCancel]}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={styles.footerCancelText}>취소</Text>
          </Touch>
          <Touch
            style={[
              styles.footerButton,
              styles.footerApply,
              !canApply && styles.footerApplyDisabled,
            ]}
            onPress={handleApply}
            disabled={!canApply}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canApply }}
          >
            <Text
              style={[
                styles.footerApplyText,
                !canApply && styles.footerApplyTextDisabled,
              ]}
            >
              적용
            </Text>
          </Touch>
        </View>
      }
    >
      <View style={styles.form}>
        <Text style={styles.intro}>선택한 글자에 링크를 걸어요.</Text>
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            focused && styles.inputFocused,
            !!error && styles.inputError,
          ]}
          value={url}
          onChangeText={text => {
            setUrl(text);
            if (error) setError('');
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="https://"
          placeholderTextColor={'#6B7280'}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          onSubmitEditing={handleApply}
          accessibilityLabel="링크 주소"
        />
        {!!error && (
          <View style={styles.errorRow}>
            <AlertCircle
              size={normalize(14)}
              color={'#DC2626'}
              strokeWidth={2}
            />
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          </View>
        )}
        {!!onRemove && (
          <Touch
            style={styles.removeButton}
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel="링크 삭제"
          >
            <Text style={styles.removeText}>링크 삭제</Text>
          </Touch>
        )}
      </View>
    </PopupModal>
  );
}
