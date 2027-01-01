import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PopupModal from '../../../components/modals/PopupModal';
import { EdgeScrollView } from '../../../components/ui';
import Touch from '../../../components/ui/Touch';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import {
  applyTextSize,
  getTextSize,
  scaleOfTextSize,
  type TextSize,
} from '../../../utils/textSize';

const OPTIONS: { value: TextSize; label: string; description: string }[] = [
  {
    value: 'system',
    label: '휴대폰 설정 따르기',
    description: '휴대폰에서 바꾼 크기를 그대로 써요',
  },
  {
    value: 'normal',
    label: '보통',
    description: '휴대폰 설정과 상관없이 늘 이 크기로 보여요',
  },
  {
    value: 'large',
    label: '크게',
    description: '휴대폰 설정과 상관없이 늘 크게 보여요',
  },
];

interface TextSizeModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function TextSizeModal({
  visible,
  onClose,
}: TextSizeModalProps) {
  const current = getTextSize() ?? 'system';
  const [selected, setSelected] = useState<TextSize>(current);

  // 고르다 그만두고 다시 열면 지금 쓰는 크기부터 보인다.
  useEffect(() => {
    if (visible) setSelected(current);
  }, [visible, current]);

  const isChanged = selected !== current;
  const scale = scaleOfTextSize(selected);

  return (
    <PopupModal
      visible={visible}
      title="글자 크기"
      titleSize="small"
      compactHeader
      onClose={onClose}
      footerDivider
      footer={
        <View style={styles.footerRow}>
          <Touch
            style={[styles.button, styles.cancel]}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>취소</Text>
          </Touch>
          <Touch
            style={[
              styles.button,
              styles.submit,
              !isChanged && styles.submitDisabled,
            ]}
            onPress={() => applyTextSize(selected)}
            disabled={!isChanged}
            accessibilityRole="button"
            accessibilityState={{ disabled: !isChanged }}
          >
            <Text
              style={[
                styles.submitText,
                !isChanged && styles.submitTextDisabled,
              ]}
            >
              이 크기로 바꾸기
            </Text>
          </Touch>
        </View>
      }
    >
      <EdgeScrollView
        hideBottomEdge
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* 미리보기는 지금 배율이 아니라 고른 배율로 그린다. */}
        <View style={styles.preview}>
          <Text
            allowFontScaling={false}
            style={[
              styles.previewTitle,
              {
                fontSize: normalize(15) * scale,
                lineHeight: normalize(21) * scale,
              },
            ]}
          >
            제주 여행 1일차
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.previewText,
              {
                fontSize: normalize(13) * scale,
                lineHeight: normalize(18) * scale,
              },
            ]}
          >
            오전 9시에 출발해요
          </Text>
        </View>

        <View accessibilityRole="radiogroup">
          {OPTIONS.map(option => {
            const checked = option.value === selected;
            return (
              <Touch
                key={option.value}
                style={styles.option}
                onPress={() => setSelected(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                accessibilityLabel={`${option.label}, ${option.description}`}
              >
                <View style={[styles.radio, checked && styles.radioChecked]} />
                <View style={styles.optionBody}>
                  <Text
                    style={[styles.label, checked && styles.labelChecked]}
                  >
                    {option.label}
                  </Text>
                  <Text style={styles.description}>
                    {keepWords(option.description)}
                  </Text>
                </View>
              </Touch>
            );
          })}
        </View>

        <Text
          style={styles.note}
          accessibilityLabel="바꾸면 앱이 처음 화면부터 다시 열려요."
        >
          {keepWords('바꾸면 앱이 처음 화면부터 다시 열려요.')}
        </Text>
      </EdgeScrollView>
    </PopupModal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(12),
  },
  preview: {
    minHeight: normalize(96),
    justifyContent: 'center',
    gap: normalize(4),
    paddingHorizontal: normalize(16),
    marginBottom: normalize(8),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
  },
  previewTitle: {
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  previewText: {
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    minHeight: normalize(60),
    paddingVertical: normalize(8),
  },
  radio: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
  },
  radioChecked: {
    borderWidth: normalize(7),
    borderColor: '#1344FF',
  },
  optionBody: {
    flex: 1,
    gap: normalize(2),
  },
  label: {
    fontSize: normalize(15),
    lineHeight: normalize(20),
    fontFamily: 'Pretendard-Medium',
    color: '#1A1A1A',
  },
  labelChecked: {
    fontFamily: 'Pretendard-Bold',
  },
  description: {
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#646B78',
  },
  note: {
    marginTop: normalize(4),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#4B5563',
  },
  footerRow: {
    flexDirection: 'row',
    gap: normalize(8),
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: normalize(56),
    paddingHorizontal: normalize(24),
    borderRadius: normalize(16),
  },
  cancel: {
    backgroundColor: '#F1F3F5',
  },
  cancelText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
  submit: {
    flex: 1,
    backgroundColor: '#1344FF',
  },
  submitDisabled: {
    backgroundColor: '#E5E7EB',
  },
  submitText: {
    fontSize: normalize(16),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
  submitTextDisabled: {
    color: '#4B5563',
  },
});
