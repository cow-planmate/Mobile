import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchChatRooms,
  fetchFriendRequests,
  fetchFriends,
  fetchMessages,
  fetchSentFriendRequests,
  removeFriend,
  respondFriendRequest,
  searchUsers,
  sendFriendRequest,
  sendMessage,
  type SentFriendRequest,
} from './api';

const KEYS = {
  all: ['social'] as const,
  friends: ['social', 'friends'] as const,
  requests: ['social', 'friend-requests'] as const,
  sentRequests: ['social', 'sent-requests'] as const,
  rooms: ['social', 'rooms'] as const,
  messages: (roomId: number) => ['social', 'messages', roomId] as const,
};

export const FRIEND_REQUESTS_QUERY_KEY = KEYS.requests;

// shortcut: RN 에는 EventSource 가 없어 웹의 SSE 대신 폴링한다. 푸시(FCM)로 새 쪽지를 받게 되면 바꾼다.
const POLL_MS = 5000;
// 처음부터 못 받았으면 반복하지 않는다. 실패 안내와 자리 표시가 번갈아 깜빡이는 것을 막는다.
const pollOnceLoaded = (query: { state: { data?: unknown } }) => (query.state.data ? POLL_MS : false);

/**
 * 상단바 쪽지 아이콘에 붙는 안 읽은 쪽지 수. 쪽지함 화면과 같은 방 목록을 쓰되 상단바는 모든
 * 화면에 떠 있으므로 느리게(30초) 확인한다. 로그인하지 않았으면 묻지 않는다.
 */
const UNREAD_POLL_MS = 30000;
export const useUnreadMessageCount = (enabled = true) =>
  useQuery({
    queryKey: KEYS.rooms,
    queryFn: fetchChatRooms,
    enabled,
    refetchInterval: UNREAD_POLL_MS,
    select: rooms => rooms.items.reduce((sum, room) => sum + room.unreadCount, 0),
  });

export const useFriends = (enabled = true) =>
  useQuery({ queryKey: KEYS.friends, queryFn: fetchFriends, enabled });
export const useFriendRequests = (enabled = true) =>
  useQuery({ queryKey: KEYS.requests, queryFn: fetchFriendRequests, enabled });
/** 내가 친구 요청을 보내고 답을 기다리는 사람들의 id */
export const useSentFriendRequestIds = (enabled = true) =>
  useQuery({
    queryKey: KEYS.sentRequests,
    queryFn: fetchSentFriendRequests,
    enabled,
    select: requests =>
      requests.filter(request => request.status === 'PENDING').map(request => request.addresseeId),
  });

export type FriendRelation = 'none' | 'friend' | 'sent' | 'received';

/** 상대와 나의 관계. 받은 요청이면 답할 때 쓸 requestId 도 준다. 목록을 못 받으면 'none'으로 본다. */
export const useFriendRelation = (userId: string | null, enabled = true) => {
  const friends = useFriends(enabled);
  const received = useFriendRequests(enabled);
  const sent = useSentFriendRequestIds(enabled);
  const requestId = received.data?.items.find(request => request.requester.userId === userId)?.id;

  let relation: FriendRelation = 'none';
  if (friends.data?.items.some(friend => friend.userId === userId)) relation = 'friend';
  else if (requestId != null) relation = 'received';
  else if (userId && sent.data?.includes(userId)) relation = 'sent';

  return { relation, requestId, isLoading: friends.isLoading || received.isLoading || sent.isLoading };
};
export const useChatRooms = () =>
  useQuery({ queryKey: KEYS.rooms, queryFn: fetchChatRooms, refetchInterval: pollOnceLoaded });
export const useUserSearch = (q: string) =>
  useQuery({ queryKey: ['social', 'search', q], queryFn: () => searchUsers(q), enabled: q.length > 0 });
export const useMessages = (roomId?: number) =>
  useQuery({
    queryKey: KEYS.messages(roomId ?? 0),
    queryFn: () => fetchMessages(roomId!),
    enabled: roomId != null,
    refetchInterval: pollOnceLoaded,
  });

export const useSendFriendRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: ({ id, status }, addresseeId) => {
      const accepted = status === 'ACCEPTED';
      // 목록을 다시 받기 전에도 바로 '요청함'으로 보이게 먼저 적어 둔다.
      if (!accepted) {
        qc.setQueryData<SentFriendRequest[]>(KEYS.sentRequests, (sent = []) => [
          ...sent,
          { id, requesterId: '', addresseeId, status: 'PENDING' },
        ]);
      }
      const refreshed = qc.invalidateQueries({ queryKey: KEYS.all });
      return accepted ? refreshed : undefined;
    },
  });
};

export const useRespondFriendRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) => respondFriendRequest(id, accept),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all }),
  });
};

export const useRemoveFriend = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: removeFriend, onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.friends }) });
};

export const useSendMessage = (roomId?: number) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => sendMessage(roomId!, content),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEYS.messages(roomId ?? 0) });
      qc.invalidateQueries({ queryKey: KEYS.rooms });
    },
  });
};
