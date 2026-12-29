import AsyncStorage from '@react-native-async-storage/async-storage';
import { UNSENT_EDITS_KEY } from '../constants/storageKeys';

/** 이보다 오래된 변경은 보내지 않는다. 그사이 다른 사람이 고친 것을 옛 내용으로 덮지 않게 한다. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** 서버에 보내지 못한 채 앱이 꺼져도 남도록 기기에 적어 두는 한 일정의 변경. */
export interface SavedUnsentEdits<Message = any> {
  messages: Message[];
  /** 새 장소의 번호를 받은 뒤에 보낼 변경. [임시 번호, 변경] */
  blockSyncs: [string, any][];
  /** 새 날짜의 번호를 받은 뒤에 만들 장소. */
  placeCreates: any[];
  /** 마지막으로 바꾼 때. */
  editedAt: number;
}

type SavedByPlan = Record<string, SavedUnsentEdits>;

const readAll = async (): Promise<SavedByPlan> => {
  try {
    const raw = await AsyncStorage.getItem(UNSENT_EDITS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed as SavedByPlan).filter(
        ([, edits]) =>
          Array.isArray(edits?.messages) &&
          Array.isArray(edits.blockSyncs) &&
          Array.isArray(edits.placeCreates) &&
          Date.now() - edits.editedAt < MAX_AGE_MS,
      ),
    );
  } catch {
    return {};
  }
};

// 읽고 고쳐 쓰는 사이에 다른 저장이 끼어들지 않게 차례대로 한다.
let lastWrite: Promise<void> = Promise.resolve();

/** null을 주면 그 일정의 것을 지운다. */
export const saveUnsentEdits = (
  planId: string,
  edits: SavedUnsentEdits | null,
): Promise<void> => {
  lastWrite = lastWrite
    .then(async () => {
      // 로그아웃한 뒤에 늦게 온 저장이 다음 계정에 남지 않게 한다.
      if (!(await AsyncStorage.getItem('accessToken'))) return;
      const all = await readAll();
      if (edits) all[planId] = edits;
      else delete all[planId];
      if (Object.keys(all).length === 0) {
        await AsyncStorage.removeItem(UNSENT_EDITS_KEY);
      } else {
        await AsyncStorage.setItem(UNSENT_EDITS_KEY, JSON.stringify(all));
      }
    })
    .catch(error => console.warn('보내지 못한 변경 저장 실패:', error));
  return lastWrite;
};

export const loadUnsentEdits = async (
  planId: string,
): Promise<SavedUnsentEdits | null> => {
  await lastWrite;
  return (await readAll())[planId] ?? null;
};

/** 보내지 못한 변경이 남은 일정 가운데 가장 최근에 바꾼 것. */
export const findUnsentPlanId = async (): Promise<string | null> => {
  await lastWrite;
  const plans = Object.entries(await readAll());
  plans.sort(([, a], [, b]) => b.editedAt - a.editedAt);
  return plans[0]?.[0] ?? null;
};
