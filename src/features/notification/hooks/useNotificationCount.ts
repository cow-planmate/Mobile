import { usePendingInvitations } from '../../../hooks/usePendingInvitations';
import { useFriendRequests } from '../../social';

/** 상단바 종에 붙는 숫자. 답할 일정 요청과 친구 요청을 더한다. */
export const useNotificationCount = (enabled = true): number => {
  const { data: invitations } = usePendingInvitations(enabled);
  const { data: friendRequests } = useFriendRequests(enabled);
  if (!enabled) return 0;
  return (invitations?.length ?? 0) + (friendRequests?.items.length ?? 0);
};
