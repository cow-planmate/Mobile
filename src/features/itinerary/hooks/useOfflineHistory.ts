import { useCallback, useEffect, useRef } from 'react';
import {
  useItinerary,
  type Day,
  type LocalEdits,
} from '../contexts/ItineraryContext';

const HISTORY_LIMIT = 50;
/** 끊긴 것을 알아채기 전 몇 초 동안 바꿀 만한 수. */
const RECENT_LIMIT = 20;
/** 한 동작에서 잇달아 바뀐 것이 다 모이고 보낼 것까지 쌓이는 시간. */
const SETTLE_MS = 100;

/**
 * 연결이 끊긴 동안의 실행 취소·다시 실행. 이때 바꾼 것은 아직 기기에만 있으므로,
 * 화면과 보내려고 쌓아 둔 것을 함께 바꾸기 전으로 돌린다.
 * 되돌릴 것이 여기에 없으면 false를 준다.
 *
 * 인터넷만 안 되면 끊긴 것을 몇 초 뒤에 알아챈다. 그 사이 바꾼 것도 되돌릴 수 있게
 * 연결된 동안에도 바뀌기 전 모습을 조금 남겨 두고, 보내지 못한 것만 골라 쓴다.
 */
export function useOfflineHistory(
  enabled: boolean,
  isConnected: boolean,
  days: Day[],
) {
  const { captureLocalEdits, restoreLocalEdits } = useItinerary();
  const recentRef = useRef<{ before: LocalEdits; changedAt: number }[]>([]);
  const isConnectedRef = useRef(isConnected);
  const pastRef = useRef<LocalEdits[]>([]);
  const futureRef = useRef<LocalEdits[]>([]);
  const currentRef = useRef<LocalEdits | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const settle = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const before = currentRef.current;
    if (!before) return;
    const now = captureLocalEdits();
    if (isConnectedRef.current) {
      recentRef.current = [
        ...recentRef.current,
        { before, changedAt: now.changedAt },
      ].slice(-RECENT_LIMIT);
      currentRef.current = now;
      return;
    }
    // 보낼 것이 그대로면 내가 바꾼 것이 아니라 새로 받은 것이다.
    if (
      now.unsent.length !== before.unsent.length ||
      now.unsent.some((item, index) => item !== before.unsent[index])
    ) {
      pastRef.current = [...pastRef.current, before].slice(-HISTORY_LIMIT);
      futureRef.current = [];
    }
    currentRef.current = now;
  }, [captureLocalEdits]);

  useEffect(() => {
    if (!enabled) return;
    currentRef.current = captureLocalEdits();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      recentRef.current = [];
      pastRef.current = [];
      futureRef.current = [];
      currentRef.current = null;
    };
  }, [enabled, captureLocalEdits]);

  useEffect(() => {
    if (!enabled) return;
    // 아직 정리하지 못한 변경은 바뀔 때의 연결 상태로 정리한다.
    if (timerRef.current) settle();
    isConnectedRef.current = isConnected;
    pastRef.current = [];
    futureRef.current = [];
    currentRef.current = captureLocalEdits();
    if (!isConnected) {
      const { messages } = currentRef.current;
      // 화면을 그리느라 보내는 때가 늦어지므로, 다음 변경 전까지 보낸 것을 그 변경의 것으로 본다.
      const startOf = (index: number) =>
        (recentRef.current[index]?.changedAt ?? Infinity) - SETTLE_MS;
      pastRef.current = recentRef.current
        .filter((_, index) =>
          messages.some(
            message =>
              message.action !== 'undo' &&
              message.action !== 'redo' &&
              message.sentAt >= startOf(index) &&
              message.sentAt < startOf(index + 1),
          ),
        )
        .map(({ before, changedAt }) => ({
          ...before,
          messages: messages.filter(
            message => message.sentAt < changedAt - SETTLE_MS,
          ),
        }));
    }
    recentRef.current = [];
  }, [enabled, isConnected, captureLocalEdits, settle]);

  useEffect(() => {
    if (!currentRef.current || currentRef.current.days === days) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(settle, SETTLE_MS);
  }, [days, settle]);

  const move = useCallback(
    (
      from: React.RefObject<LocalEdits[]>,
      to: React.RefObject<LocalEdits[]>,
    ) => {
      if (isConnectedRef.current) return false;
      settle();
      const target = from.current[from.current.length - 1];
      const now = currentRef.current;
      if (!target || !now || !restoreLocalEdits(target)) return false;
      from.current.pop();
      to.current.push(now);
      currentRef.current = captureLocalEdits();
      return true;
    },
    [captureLocalEdits, restoreLocalEdits, settle],
  );

  const undo = useCallback(() => move(pastRef, futureRef), [move]);
  const redo = useCallback(() => move(futureRef, pastRef), [move]);
  return { undo, redo };
}
