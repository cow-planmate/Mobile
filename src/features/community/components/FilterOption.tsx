import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import Check from 'lucide-react-native/dist/esm/icons/check';
import { normalize } from '../../../utils/normalize';

/**
 * 팝업 안의 선택 칩. 회색 면이 기본이고 고른 것만 검정으로 채운다 —
 * 파랑은 팝업 아래 '적용하기' 같은 단추 하나에만 쓴다.
 * 여행기 상세 필터와 게시판 정렬 창이 같은 모양을 쓴다.
 */
export default function FilterOption({
  label,
  selected,
  onPress,
  showCheck = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** 고른 칩에 체크를 붙여 색만으로 알리지 않는다. */
  showCheck?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.option, selected && styles.optionSelected]}
      onPress={onPress}
      activeOpacity={0.8}
      // 칩 높이(36)는 보이는 대로 두고, 위아래 터치 영역만 넓혀 44를 맞춘다. 칩 사이 간격이 8이라 겹치지 않는다.
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {showCheck && selected ? (
        <Check size={normalize(14)} color={'#FFFFFF'} strokeWidth={3} />
      ) : null}
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  option: {
    height: normalize(36),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(4),
    paddingHorizontal: normalize(14),
    borderRadius: 9999,
    backgroundColor: '#F1F3F5',
  },
  optionSelected: {
    backgroundColor: '#1A1A1A',
  },
  // 회색 면 위 글자라 textLabel(6.8:1)을 쓴다.
  optionText: {
    fontSize: normalize(14),
    fontFamily: 'Pretendard-Medium',
    color: '#4B5563',
  },
  optionTextSelected: {
    fontFamily: 'Pretendard-SemiBold',
    color: '#FFFFFF',
  },
});
