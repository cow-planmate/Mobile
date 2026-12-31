import AsyncStorage from '@react-native-async-storage/async-storage';
import { WRITING_DRAFTS_KEY } from '../../../constants/storageKeys';

/** 게시글과 여행기를 따로 하나씩 남긴다. */
export type WritingDraftKind = 'post' | 'feed';

export interface SavedWritingDraft<T> {
  value: T;
  savedAt: number;
}

type SavedByKind = Partial<Record<WritingDraftKind, SavedWritingDraft<any>>>;

const readAll = async (): Promise<SavedByKind> => {
  try {
    const raw = await AsyncStorage.getItem(WRITING_DRAFTS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

// 읽고 고쳐 쓰는 사이에 다른 저장이 끼어들지 않게 차례대로 한다.
let lastWrite: Promise<void> = Promise.resolve();

/** null을 주면 그 글을 지운다. */
export const saveWritingDraft = <T>(
  kind: WritingDraftKind,
  value: T | null,
): Promise<void> => {
  const savedAt = Date.now();
  lastWrite = lastWrite
    .then(async () => {
      // 로그아웃한 뒤에 늦게 온 저장이 다음 계정에 남지 않게 한다.
      if (!(await AsyncStorage.getItem('accessToken'))) return;
      const all = await readAll();
      if (value) all[kind] = { value, savedAt };
      else delete all[kind];
      if (Object.keys(all).length === 0) {
        await AsyncStorage.removeItem(WRITING_DRAFTS_KEY);
      } else {
        await AsyncStorage.setItem(WRITING_DRAFTS_KEY, JSON.stringify(all));
      }
    })
    .catch(error => console.warn('쓰던 글 저장 실패:', error));
  return lastWrite;
};

export const loadWritingDraft = async <T>(
  kind: WritingDraftKind,
): Promise<SavedWritingDraft<T> | null> => {
  await lastWrite;
  const saved = (await readAll())[kind];
  return saved?.value && typeof saved.savedAt === 'number' ? saved : null;
};

/** '어제 오후 8:20에 저장됨' */
export const savedAtLabel = (savedAt: number, now: number = Date.now()) => {
  const date = new Date(savedAt);
  const today = new Date(now);
  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );
  const day =
    date.toDateString() === today.toDateString()
      ? '오늘'
      : date.toDateString() === yesterday.toDateString()
      ? '어제'
      : `${date.getMonth() + 1}월 ${date.getDate()}일`;
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${hours < 12 ? '오전' : '오후'} ${
    hours % 12 || 12
  }:${minutes}에 저장됨`;
};
