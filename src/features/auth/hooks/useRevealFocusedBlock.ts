import { useCallback, useEffect, useRef } from 'react';
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from 'react-native';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { normalize } from '../../../utils/normalize';

// 안드로이드가 입력칸을 보이게 미는 움직임이 끝난 뒤에 잰다.
const REVEAL_DELAY_MS = 150;
// 자리가 모자라면 칸 위 이름표까지만 가리고, 입력칸은 밀려나지 않게 한다.
const LABEL_HEIGHT = normalize(24);

/**
 * 키보드가 열리면 쓰는 칸만 보이고 그 아래 안내(조건, 오류)는 고정 버튼 뒤로 가린다.
 * 칸과 안내를 묶은 상자의 아래 끝까지 보이도록 가린 만큼만 더 민다.
 */
export function useRevealFocusedBlock(focusedField: string | null) {
  const isKeyboardVisible = useKeyboardVisible();
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const blocksRef = useRef<Record<string, View | null>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reveal = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!focusedField || !isKeyboardVisible) return;
    timerRef.current = setTimeout(() => {
      const block = blocksRef.current[focusedField];
      const scroll = scrollRef.current;
      if (!block || !scroll) return;
      block.measureInWindow((_x, y, _width, height) => {
        // ScrollView의 타입에는 없지만 실제 뷰라 같은 방법으로 잴 수 있다.
        (scroll as unknown as View).measureInWindow(
          (_sx, scrollTop, _sWidth, scrollHeight) => {
            const hidden = Math.min(
              y + height - (scrollTop + scrollHeight),
              y + LABEL_HEIGHT - scrollTop,
            );
            if (hidden <= 0) return;
            scroll.scrollTo({ y: scrollYRef.current + hidden, animated: true });
          },
        );
      });
    }, REVEAL_DELAY_MS);
  }, [focusedField, isKeyboardVisible]);

  useEffect(() => {
    reveal();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [reveal]);

  return {
    scrollProps: {
      ref: scrollRef,
      scrollEventThrottle: 16,
      // 키보드를 피하는 창은 키보드가 열린 뒤에 줄어들기도 한다.
      onLayout: reveal,
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollYRef.current = event.nativeEvent.contentOffset.y;
      },
    },
    /** 칸과 안내를 묶은 상자에 준다. 안내가 늘어 상자가 커져도 다시 맞춘다. */
    blockProps: (name: string) => ({
      ref: (view: View | null) => {
        blocksRef.current[name] = view;
      },
      onLayout: () => {
        if (name === focusedField) reveal();
      },
    }),
  };
}
