import type { PendingInvitation } from '../../../api/trips';
import type { FriendRequestItem } from '../../social';

export type NotificationKind = 'invite' | 'editRequest' | 'friend';

export interface NotificationItem {
  /** 일정 요청과 친구 요청의 번호가 겹칠 수 있어 종류를 붙여 구분한다. */
  key: string;
  id: number;
  kind: NotificationKind;
  nickname: string;
  /** 친구 요청에는 없다. */
  planId?: string;
  planName?: string;
}

export const NOTIFICATION_LABELS: Record<NotificationKind, string> = {
  invite: '일정 초대',
  editRequest: '편집 권한 요청',
  friend: '친구 요청',
};

export const fromInvitation = (
  invitation: PendingInvitation,
): NotificationItem => ({
  key: `plan-${invitation.requestId}`,
  id: invitation.requestId,
  kind: invitation.type === 'REQUEST' ? 'editRequest' : 'invite',
  nickname: invitation.senderNickname,
  planId: invitation.planId,
  planName: invitation.planName,
});

export const fromFriendRequest = (
  request: FriendRequestItem,
): NotificationItem => ({
  key: `friend-${request.id}`,
  id: request.id,
  kind: 'friend',
  nickname: request.requester.nickname,
});

export const describeAccepted = ({ kind, nickname }: NotificationItem) => {
  if (kind === 'friend') return `${nickname}님과 친구가 됐어요`;
  if (kind === 'editRequest') return `${nickname}님을 편집자로 추가했어요`;
  return '일정에 참여했어요';
};

export const describeRejected = ({ kind }: NotificationItem) => {
  if (kind === 'friend') return '친구 요청을 거절했어요';
  if (kind === 'editRequest') return '편집 권한 요청을 거절했어요';
  return '초대를 거절했어요';
};
