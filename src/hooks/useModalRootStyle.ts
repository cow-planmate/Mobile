import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * 화면 전체를 덮는 Modal의 바깥 틀에 얹는 스타일.
 *
 * 안드로이드는 Modal을 처음 그릴 때 상태바를 뺀 높이로 재고 뒤늦게 고친다. 그대로 두면
 * 창이 뜨다가 살짝 내려앉고 화면 아래가 잠깐 어두워지지 않아, 처음부터 다 채운다.
 */
export function useModalRootStyle() {
  const { height } = useWindowDimensions();
  return useMemo(() => ({ minHeight: height }), [height]);
}
