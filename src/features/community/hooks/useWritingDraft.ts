import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  loadWritingDraft,
  saveWritingDraft,
  type WritingDraftKind,
} from '../utils/writingDraft';

/** 글자마다 저장하지 않고 손을 멈춘 뒤에 한 번 저장한다. */
const SAVE_DELAY_MS = 500;

interface WritingDraftOptions<T> {
  kind: WritingDraftKind;
  /** 이미 올린 글을 수정할 때는 쓰지 않는다. */
  enabled: boolean;
  /** 지금 쓰고 있는 내용. 남길 것이 없으면 null. */
  draft: T | null;
  onRestore: (value: T) => void;
}

/**
 * 쓰던 글을 기기에 남겨, 앱이 꺼졌다 켜져도 이어 쓰게 한다.
 *
 * 화면이 사라지는 것만으로는 지우지 않는다. 앱이 꺼질 때도 화면은 사라지기
 * 때문이다. 등록했거나 스스로 나갔을 때 부르는 쪽이 endDraft로 지운다.
 */
export function useWritingDraft<T>({
  kind,
  enabled,
  draft,
  onRestore,
}: WritingDraftOptions<T>) {
  /** 불러온 글을 저장했던 때. 불러온 것이 없으면 null. */
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);

  const json = draft ? JSON.stringify(draft) : null;
  const latestJson = useRef(json);
  latestJson.current = json;
  const savedJson = useRef<string | null>(null);
  const canSave = useRef(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  const flush = useCallback(() => {
    if (!canSave.current || latestJson.current === savedJson.current) return;
    savedJson.current = latestJson.current;
    void saveWritingDraft(
      kind,
      latestJson.current ? JSON.parse(latestJson.current) : null,
    );
  }, [kind]);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void loadWritingDraft<T>(kind).then(saved => {
      if (!alive) return;
      // 불러오는 사이에 이미 쓰기 시작했으면 덮지 않는다.
      if (saved && latestJson.current === null) {
        savedJson.current = JSON.stringify(saved.value);
        onRestoreRef.current(saved.value);
        setRestoredAt(saved.savedAt);
      }
      setIsReady(true);
    });
    return () => {
      alive = false;
    };
  }, [enabled, kind]);

  // 저장된 글을 다 읽기 전에 저장하면 빈 화면이 그것을 지워 버린다.
  useEffect(() => {
    if (!isReady) return;
    canSave.current = true;
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') flush();
    });
    return () => {
      subscription.remove();
      flush();
      canSave.current = false;
    };
  }, [isReady, flush]);

  useEffect(() => {
    if (!isReady) return;
    const timer = setTimeout(flush, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [json, isReady, flush]);

  /** 등록했거나 나갔다. 남긴 글을 지우고 더 저장하지 않는다. */
  const endDraft = useCallback(() => {
    if (!enabled) return;
    canSave.current = false;
    void saveWritingDraft(kind, null);
  }, [enabled, kind]);

  /** 불러온 글을 버렸다. 새로 쓰는 글은 다시 저장한다. */
  const forgetRestored = useCallback(() => {
    savedJson.current = null;
    void saveWritingDraft(kind, null);
    setRestoredAt(null);
  }, [kind]);

  return { restoredAt, endDraft, forgetRestored };
}
