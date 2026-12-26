import type { FullPlanPayload } from '../../../api/trips';
import {
  clearGuestDraft,
  loadGuestDraft,
  toFullPlanPayload,
} from './guestDraft';

interface PromoteDeps {
  createPlan: (payload: FullPlanPayload) => Promise<{ planId?: string }>;
  renamePlan: (planId: string, name: string) => Promise<void>;
}

/**
 * 기기에 있던 임시 일정을 서버 일정으로 올린다. 서버가 일정 번호를 돌려준 뒤에만
 * 임시 일정을 지우므로, 어느 단계에서 실패해도 사용자가 짠 내용은 기기에 남는다.
 */
export async function promoteGuestDraft({
  createPlan,
  renamePlan,
}: PromoteDeps): Promise<string> {
  const draft = await loadGuestDraft();
  if (!draft) {
    throw new Error('저장할 임시 일정이 없어요.');
  }

  const result = await createPlan(toFullPlanPayload(draft));
  const planId = result?.planId;
  if (!planId) {
    throw new Error('서버 응답에 일정 번호가 없어요.');
  }
  // 여기서 멈추면 이미 만든 일정을 두고 다시 저장하게 되어 같은 일정이 두 개 생긴다.
  try {
    await clearGuestDraft();
  } catch (error) {
    console.warn('임시 일정 지우기 실패:', error);
  }

  // 서버가 정한 기본 이름 대신 사용자가 지은 이름을 쓴다. 이름만 못 바꿔도 일정은 저장된 것이다.
  if (draft.planName && draft.planName !== draft.destination) {
    try {
      await renamePlan(String(planId), draft.planName);
    } catch (error) {
      console.warn('임시 일정 이름 반영 실패:', error);
    }
  }

  return String(planId);
}
