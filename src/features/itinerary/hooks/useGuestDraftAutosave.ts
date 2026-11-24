import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { Day } from '../contexts/ItineraryContext';
import { daysToDraftDays, saveGuestDraft } from '../utils/guestDraft';

const AUTOSAVE_DELAY_MS = 1000;

interface Options {
  /** 비회원 임시 일정을 편집 중일 때만 켠다. */
  enabled: boolean;
  days: Day[];
  planName: string;
  meta: {
    destination: string;
    destinationId: number;
    adults: number;
    children: number;
  };
}

/**
 * 편집한 내용을 기기에 자동으로 저장한다. 바꾼 뒤 1초 동안 더 바뀌지 않으면
 * 마지막 값을 한 번 저장하고, 화면을 나가거나 꺼질 때 대기 중인 변경은 바로 저장한다.
 */
export function useGuestDraftAutosave({ enabled, days, planName, meta }: Options) {
  const latestRef = useRef({ days, planName, meta });
  latestRef.current = { days, planName, meta };
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 임시 일정을 서버에 올리는 동안에는 저장하지 않는다. 올린 뒤에 지운 보관함을 되살리면 안 된다.
  const suspendedRef = useRef(false);

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    if (suspendedRef.current) return;

    const current = latestRef.current;
    // 일정을 아직 불러오는 중이면 빈 값으로 저장된 일정을 덮어쓰지 않는다.
    if (current.days.length === 0) return;

    await saveGuestDraft({
      version: 1,
      planName: current.planName,
      ...current.meta,
      days: daysToDraftDays(current.days),
      updatedAt: Date.now(),
    });
  }, []);

  useEffect(() => {
    if (!enabled || days.length === 0 || suspendedRef.current) return;
    dirtyRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
  }, [enabled, days, planName, flush]);

  // 화면을 나가거나 꺼질 때 대기 중인 변경을 잃지 않는다.
  useEffect(
    () => () => {
      void flush();
    },
    [enabled, flush],
  );

  const suspend = useCallback(() => {
    suspendedRef.current = true;
    dirtyRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resume = useCallback(() => {
    suspendedRef.current = false;
  }, []);

  // 최근 앱 목록에서 밀어 끄면 화면이 닫히는 정리 단계가 돌지 않는다.
  // 백그라운드로 가는 순간 대기 중인 변경을 저장해 둔다.
  useEffect(() => {
    if (!enabled) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') void flush();
    });
    return () => subscription.remove();
  }, [enabled, flush]);

  return { flush, suspend, resume };
}
