import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Touch from '../../../components/ui/Touch';
import { useAlert } from '../../../contexts/AlertContext';
import { keepWords } from '../../../utils/keepWords';
import { normalize } from '../../../utils/normalize';
import { savedAtLabel, type WritingDraftKind } from '../utils/writingDraft';

const COPY: Record<WritingDraftKind, { title: string; lose: string }> = {
  post: { title: '쓰던 글을 불러왔어요', lose: '불러온 글은 사라져요.' },
  feed: {
    title: '쓰던 여행기를 불러왔어요',
    lose: '불러온 여행기는 사라져요.',
  },
};

interface Props {
  kind: WritingDraftKind;
  savedAt: number;
  disabled?: boolean;
  onStartNew: () => void;
}

/** 쓰던 글을 불러왔다고 알리고, 원하면 비우고 새로 쓰게 한다. */
export default function WritingDraftNotice({
  kind,
  savedAt,
  disabled = false,
  onStartNew,
}: Props) {
  const { showAlert } = useAlert();
  const copy = COPY[kind];

  const confirmStartNew = () =>
    showAlert({
      title: '새로 쓸까요?',
      message: copy.lose,
      buttons: [
        { text: '계속 쓰기', style: 'cancel' },
        { text: '새로 쓰기', style: 'destructive', onPress: onStartNew },
      ],
    });

  return (
    <View style={styles.card}>
      <View style={styles.texts}>
        <Text style={styles.title}>{keepWords(copy.title)}</Text>
        <Text style={styles.savedAt}>{savedAtLabel(savedAt)}</Text>
      </View>
      <Touch
        style={styles.button}
        onPress={confirmStartNew}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="새로 쓰기"
        accessibilityState={{ disabled }}
      >
        <Text style={styles.buttonText}>새로 쓰기</Text>
      </Touch>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(8),
    paddingVertical: normalize(10),
    paddingLeft: normalize(16),
    paddingRight: normalize(12),
    borderRadius: normalize(20),
    backgroundColor: '#FFFFFF',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: normalize(15),
    lineHeight: normalize(21),
    fontFamily: 'Pretendard-SemiBold',
    color: '#1A1A1A',
  },
  savedAt: {
    marginTop: normalize(2),
    fontSize: normalize(13),
    lineHeight: normalize(18),
    fontFamily: 'Pretendard-Regular',
    color: '#6B7280',
  },
  button: {
    minHeight: normalize(44),
    paddingHorizontal: normalize(14),
    borderRadius: normalize(12),
    backgroundColor: '#F1F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Bold',
    color: '#1A1A1A',
  },
});
