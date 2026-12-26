import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { normalize } from '../../utils/normalize';
import { useTextScale } from '../../utils/textScale';

/** 안 읽은 수를 알리는 빨간 표시. 글자를 키우면 칸도 같이 커진다. */
export default function CountBadge({
  count,
  size = 20,
}: {
  count: number;
  size?: number;
}) {
  const height = normalize(size) * useTextScale();
  return (
    <View
      style={[
        styles.badge,
        { minWidth: height, height, borderRadius: height / 2 },
      ]}
    >
      <Text style={styles.text}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: normalize(5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
  },
  text: {
    fontSize: normalize(12),
    fontFamily: 'Pretendard-Bold',
    color: '#FFFFFF',
  },
});
