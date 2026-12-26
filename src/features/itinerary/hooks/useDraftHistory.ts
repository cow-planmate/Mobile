import { useCallback, useEffect, useRef } from 'react';
import type { Day } from '../contexts/ItineraryContext';

const HISTORY_LIMIT = 50;

/**
 * 비회원 임시 일정의 실행 취소·다시 실행. 서버 일정은 서버가 기록을 갖지만
 * 임시 일정은 기기에만 있어 바뀌기 전 모습을 여기에 쌓아 둔다.
 */
export function useDraftHistory(
  enabled: boolean,
  days: Day[],
  setDays: (days: Day[]) => void,
) {
  const pastRef = useRef<Day[][]>([]);
  const futureRef = useRef<Day[][]>([]);
  // 불러온 뒤 처음 본 모습이 되돌릴 수 있는 가장 앞이다.
  const currentRef = useRef<Day[] | null>(null);

  useEffect(() => {
    if (!enabled || days.length === 0) {
      pastRef.current = [];
      futureRef.current = [];
      currentRef.current = null;
      return;
    }
    // 되돌리면서 넣은 값은 이미 현재 값이라 새 변경으로 쌓지 않는다.
    if (days === currentRef.current) return;
    if (currentRef.current) {
      pastRef.current = [...pastRef.current, currentRef.current].slice(
        -HISTORY_LIMIT,
      );
      futureRef.current = [];
    }
    currentRef.current = days;
  }, [enabled, days]);

  const move = useCallback(
    (from: React.RefObject<Day[][]>, to: React.RefObject<Day[][]>) => {
      const target = from.current.pop();
      if (!target || !currentRef.current) return;
      to.current.push(currentRef.current);
      currentRef.current = target;
      setDays(target);
    },
    [setDays],
  );

  const undo = useCallback(() => move(pastRef, futureRef), [move]);
  const redo = useCallback(() => move(futureRef, pastRef), [move]);
  return { undo, redo };
}
