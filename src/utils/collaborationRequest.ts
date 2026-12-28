export type CollaborationRequestType = 'INVITE' | 'REQUEST';

/** 내가 보낸 요청이 거절됐다는 앱 안의 신호. 홈이 받아 권한 없음 화면에 전한다. */
export const REQUEST_REJECTED_EVENT = 'collaborationRequestRejected';

export function normalizeCollaborationRequestType(
  raw: unknown,
): CollaborationRequestType {
  return raw === 'REQUEST' ? 'REQUEST' : 'INVITE';
}

export function collaborationRequestNoun(
  type: CollaborationRequestType | undefined,
): string {
  return type === 'REQUEST' ? '편집 권한 요청' : '초대';
}

export interface CollaborationRequestResult {
  status: 'ACCEPTED' | 'REJECTED';

  receiverNickname: string;
  planName: string;
}

export function parseCollaborationRequestResult(
  raw: unknown,
): CollaborationRequestResult | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const { result, receiverNickname, planName } = raw as Record<string, unknown>;
  if (result !== 'ACCEPTED' && result !== 'REJECTED') {
    return null;
  }

  return {
    status: result,
    receiverNickname:
      typeof receiverNickname === 'string' ? receiverNickname : '상대방',
    planName: typeof planName === 'string' ? planName : '',
  };
}

export function describeRequestResultTitle(
  result: CollaborationRequestResult,
): string {
  return result.status === 'ACCEPTED'
    ? '요청이 수락됐어요'
    : '요청이 거절됐어요';
}

export function describeRequestResultMessage(
  result: CollaborationRequestResult,
): string {
  const target = result.planName ? `'${result.planName}' ` : '';
  const verb = result.status === 'ACCEPTED' ? '수락했어요' : '거절했어요';
  return `${result.receiverNickname}님이 ${target}요청을 ${verb}.`;
}
