import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ChevronRight from 'lucide-react-native/dist/esm/icons/chevron-right';
import Flame from 'lucide-react-native/dist/esm/icons/flame';
import { tokens } from '../../../theme/tokens';
import { normalize } from '../../../utils/normalize';
import { CommunityPostSummary } from '../types';

/** 한 줄 높이. 터치 최소(44) 위라 좁은 화면 보정 없이 숫자 그대로 둔다. */
export const TICKER_HEIGHT = 52;
export const TICKER_INTERVAL_MS = 3000;
const SLIDE_MS = 400;

/**
 * 지금 뜨는 글 한 줄. 1~3위가 위로 밀려 올라오며 번갈아 보인다.
 *
 * 끝에 1위 복제본을 한 장 더 붙여 두고, 거기 닿으면 움직임 없이 맨 앞으로
 * 되돌려 끊김 없이 돈다. 누르면 그때 보이는 글로 간다. 화면 낭독기가 켜져
 * 있으면 돌지 않고 세 줄을 한 번에 읽어 주며, 움직임 줄이기가 켜져 있으면
 * 미끄러지지 않고 바로 바뀐다.
 */
export default function HotPostTicker({
  posts,
  onPress,
}: {
  posts: CommunityPostSummary[];
  onPress: (postId: string) => void;
}) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const offset = useRef(new Animated.Value(0)).current;
  // 미끄러진 칸 수(0~count)와 지금 보이는 글의 순번.
  const posRef = useRef(0);
  const indexRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(enabled => {
        if (!cancelled) setReduceMotion(enabled);
      });
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then(enabled => {
        if (!cancelled) setScreenReader(enabled);
      });
    const subs = [
      AccessibilityInfo.addEventListener(
        'reduceMotionChanged',
        setReduceMotion,
      ),
      AccessibilityInfo.addEventListener(
        'screenReaderChanged',
        setScreenReader,
      ),
    ];
    return () => {
      cancelled = true;
      subs.forEach(sub => sub.remove());
    };
  }, []);

  const count = posts.length;
  // 게시판을 바꿔 글이 달라지면 1위부터 다시 돈다.
  const postIds = posts.map(post => post.id).join(',');

  useEffect(() => {
    posRef.current = 0;
    indexRef.current = 0;
    offset.setValue(0);
    if (count < 2 || screenReader) return;

    const timer = setInterval(() => {
      const pos = posRef.current + 1;
      posRef.current = pos;
      indexRef.current = pos % count;
      const finish = () => {
        if (pos === count) {
          posRef.current = 0;
          offset.setValue(0);
        }
      };
      if (reduceMotion) {
        offset.setValue(-TICKER_HEIGHT * pos);
        finish();
        return;
      }
      Animated.timing(offset, {
        toValue: -TICKER_HEIGHT * pos,
        duration: SLIDE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(finish);
    }, TICKER_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      offset.stopAnimation();
    };
  }, [count, postIds, screenReader, reduceMotion, offset]);

  if (count === 0) return null;

  const slides = count > 1 ? [...posts, posts[0]] : posts;
  const label = posts
    .map((post, i) => `${i + 1}위 ${post.title} 추천 ${post.likes}`)
    .join(', ');

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={() => onPress(String(posts[indexRef.current].id))}
      accessibilityRole="button"
      accessibilityLabel={`지금 뜨는 글: ${label}`}
    >
      <Flame
        size={normalize(18)}
        color={tokens.colors.danger}
        strokeWidth={2.2}
      />
      <View style={styles.window}>
        <Animated.View style={{ transform: [{ translateY: offset }] }}>
          {slides.map((post, i) => (
            <View key={`${post.id}-${i}`} style={styles.slide}>
              <View style={styles.rankBox}>
                <Text style={styles.rank}>{(i % count) + 1}</Text>
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {post.title}
              </Text>
            </View>
          ))}
        </Animated.View>
      </View>
      <ChevronRight
        size={normalize(18)}
        color={tokens.colors.textMuted}
        strokeWidth={2}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    height: TICKER_HEIGHT,
    paddingLeft: normalize(tokens.spacing.m),
    paddingRight: normalize(12),
    borderRadius: tokens.radius.xl,
    backgroundColor: tokens.colors.white,
  },
  rowPressed: {
    backgroundColor: tokens.colors.surface,
  },
  // 순위는 회색 면 위 14 굵은 숫자. 앞머리는 글자 대신 빨간 불꽃 아이콘.
  rankBox: {
    width: normalize(24),
    height: normalize(24),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.radius.s,
    backgroundColor: tokens.colors.pageGround,
  },
  window: {
    flex: 1,
    minWidth: 0,
    height: TICKER_HEIGHT,
    overflow: 'hidden',
  },
  slide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(10),
    height: TICKER_HEIGHT,
  },
  rank: {
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.bold,
    color: tokens.colors.text,
    fontVariant: ['tabular-nums'],
  },
  title: {
    flex: 1,
    fontSize: normalize(tokens.fontSize.s),
    fontFamily: tokens.fontFamily.semibold,
    color: tokens.colors.text,
  },
});
