import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import FastImage from 'react-native-fast-image';
import { tokens } from '../../../theme/tokens';
import { resolveAvatarUrl } from '../utils/avatar';
import FallbackImage from '../../../components/common/FallbackImage';

// 사진이 없을 때의 바탕색. 모두 흰 글자가 4.5:1 이상 읽히는 값이고, 이름이 같으면
// 늘 같은 색이 나와 사람을 구분하는 단서가 된다.
const FALLBACK_COLORS = [
  tokens.colors.primary,
  '#0F766E',
  '#B45309',
  '#7C3AED',
  '#BE185D',
  '#4D7C0F',
];

const fallbackColor = (name?: string | null): string => {
  const text = name || '?';
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 997;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
};

interface UserAvatarProps {

  name?: string | null;

  imageUrl?: string | null;

  avatarHash?: string | null;
  size?: number;
}

export default function UserAvatar({
  name,
  imageUrl,
  avatarHash,
  size = 28,
}: UserAvatarProps) {
  const uri = resolveAvatarUrl(imageUrl, avatarHash, size * 2);

  const shape = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  return (
    <FallbackImage
      uri={uri}
      style={shape}
      priority={FastImage.priority.low}
      fallback={
        <View
          style={[
            styles.fallback,
            shape,
            { backgroundColor: fallbackColor(name) },
          ]}
        >
          <Text style={[styles.initial, { fontSize: size * 0.45 }]}>
            {(name || '?').charAt(0)}
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: tokens.colors.white,
    fontFamily: tokens.fontFamily.bold,
  },
});
