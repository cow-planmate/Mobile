import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { createProtoSyncClient, ProtoSyncClient } from './protoSyncClient';
import FastImage from 'react-native-fast-image';

import gravatarUrl from '../utils/gravatarUrl';
import axios from 'axios';
import { resolveApiUrl } from '../utils/apiUrl';
import { ensureFreshAccessToken } from '../api/axiosConfig';
import { createPlanChecklistSyncMessage } from '../api/checklist';
import { createUndoGroups } from './undoGroups';

const ROOM_READY_FALLBACK_MS = 2000;


// 연결이 오래 끊겨 있어도 큐가 무한정 자라지 않도록 상한을 둔다.
const MAX_QUEUED_MESSAGES = 500;

const MAX_PREFETCHED_AVATARS = 200;

/** 화면을 떠난 뒤 다시 연결되기를 기다리는 가장 긴 시간. */
const MAX_LEAVING_MS = 10 * 60 * 1000;
/** 보낸 뒤 새 장소의 번호를 받아 이어서 바꾼 것까지 보낼 틈. */
const CLOSE_AFTER_FLUSH_MS = 3000;

const BLOCK_CHECK_TIMEOUT_MS = 5000;

/** 지금 서버에 있는 장소들. 물어보지 못하면 null을 준다. */
const fetchBlocks = async (planId: string): Promise<any[] | null> => {
  try {
    const { data } = await axios.get(
      resolveApiUrl(`/api/plan/${planId}/complete`),
      { timeout: BLOCK_CHECK_TIMEOUT_MS },
    );
    return Array.isArray(data?.placeBlocks) ? data.placeBlocks : null;
  } catch {
    return null;
  }
};

const blockIdOf = (block: any) =>
  String(block.blockId ?? block.timetablePlaceBlockId ?? block.id);

interface OutgoingMessage {
  planId: string;
  action: string;
  targetName: string;
  target: any;
  eventId?: string;
  /** 한 번 보냈지만 서버가 받았는지 모르는 채 끊겨 다시 보내는 것. */
  resent?: boolean;
}

const isBlockCreate = (msg: { action: string; targetName: string }) =>
  msg.action === 'create' && msg.targetName === 'timetableplaceblock';

const isSameBlock = (block: any, dto: any) =>
  String(block.timeTableId ?? block.timetableId) === String(dto.timeTableId) &&
  String(block.placeId ?? '') === String(dto.placeId ?? '') &&
  String(block.blockStartTime).slice(0, 5) ===
    String(dto.blockStartTime).slice(0, 5) &&
  String(block.blockEndTime).slice(0, 5) ===
    String(dto.blockEndTime).slice(0, 5);

const isBlockUpdate = (msg: { action: string; targetName: string }) =>
  msg.action === 'update' && msg.targetName === 'timetableplaceblock';

const wsLog = (...args: unknown[]) => {
  if (__DEV__) {
    console.log(...args);
  }
};

interface UserPresence {
  uid: string;
  userNickname: string;
  avatarUrl?: string;
  userInfo?: {
    email?: string;
    nickname?: string;
  };
}

interface WebSocketContextType {
  isConnected: boolean;
  onlineUsers: UserPresence[];
  connect: (planId: string) => void;
  /** 바로 끊는다. 로그아웃처럼 더 보내면 안 될 때 쓴다. */
  disconnect: () => void;
  /** 화면을 떠난다. 아직 보내지 못한 변경이 있으면 다 보낸 뒤에 끊는다. */
  leaveRoom: () => void;

  getCurrentRoomId: () => string | null;
  sendMessage: (
    action: string,
    targetName: string,
    target: any,
    eventId?: string,
  ) => void;
  /** 서버가 내 이름으로 일정을 바꿨을 때(AI 제안 반영) 부른다. 되돌리기 단위를 맞춘다. */
  noteServerEdit: () => void;
  subscribeToMessages: (callback: (msg: any) => void) => void;
  unsubscribeFromMessages: (callback: (msg: any) => void) => void;
}

const WebSocketContext = createContext<WebSocketContextType>(
  {} as WebSocketContextType,
);

export const useWebSocket = () => useContext(WebSocketContext);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {

  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<UserPresence[]>([]);
  const stompClient = useRef<ProtoSyncClient | null>(null);
  const currentPlanId = useRef<string | null>(null);
  const isConnectingRef = useRef<boolean>(false);
  const messageListeners = useRef<Set<(msg: any) => void>>(new Set());
  const messageQueue = useRef<OutgoingMessage[]>([]);
  /** 다시 보낸 새 장소(eventId)와 처음 받은 번호. 두 번 만들어지면 나중 것을 지운다. */
  const resentCreates = useRef(new Map<string, string | null>());

  const undoGroups = useRef(createUndoGroups()).current;

  /** 화면은 떠났지만 보낼 것이 남아 연결을 이어 가는 동안의 타이머. */
  const leavingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeAfter = (delay: number) => {
    if (leavingTimer.current) clearTimeout(leavingTimer.current);
    leavingTimer.current = setTimeout(() => {
      // 서버가 받았는지 아직 모르면 조금 더 기다린다. 끊긴 것이면 곧 대기 목록으로 돌아온다.
      if (stompClient.current?.hasUnconfirmed) closeAfter(CLOSE_AFTER_FLUSH_MS);
      else disconnect();
    }, delay);
  };

  const isRoomReadyRef = useRef<boolean>(false);
  /** 연결이 한 번 끊겼는지. 그사이 다른 사람이 장소를 지웠을 수 있다. */
  const hadGapRef = useRef(false);
  /** 쌓인 변경을 보내기 전에 장소가 아직 있는지 묻는 중이면 그 약속. */
  const blockCheckRef = useRef<Promise<void> | null>(null);
  const readyFallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connectGenerationRef = useRef(0);

  const prefetchedAvatarsRef = useRef<Set<string>>(new Set());

  // disconnect가 currentPlanId를 비운 뒤에도 도착하는 지연 전송을 원래 방에
  // 귀속시키기 위해 마지막으로 접속한 방을 따로 남긴다.
  const lastPlanIdRef = useRef<string | null>(null);

  /** 서버가 준 접속자 목록을 화면이 쓰는 모양으로 맞추고 아바타를 미리 받아 둔다. */
  const normalizePresenceUsers = useCallback((users: any[]) => {
    return users.map(u => {
      const rawUid = u.uid || u.userId || u.id || '';
      const uidStr = String(rawUid).toLowerCase();
      const nicknameStr =
        u.userNickname || u.userInfo?.nickname || u.nickname || '참여자';
      const email = u.userInfo?.email || u.email;
      const url = email ? gravatarUrl(email) : undefined;

      if (url && !prefetchedAvatarsRef.current.has(url)) {
        if (prefetchedAvatarsRef.current.size >= MAX_PREFETCHED_AVATARS) {
          const oldest = prefetchedAvatarsRef.current.values().next().value;
          if (oldest !== undefined) {
            prefetchedAvatarsRef.current.delete(oldest);
          }
        }
        prefetchedAvatarsRef.current.add(url);
        FastImage.preload([{ uri: url }]);
      }
      return {
        ...u,
        uid: uidStr,
        userNickname: nicknameStr,
        avatarUrl: url,
        userInfo: { nickname: nicknameStr, email },
      };
    });
  }, []);

  const flushQueue = useCallback((client: ProtoSyncClient, planId: string) => {
    isRoomReadyRef.current = true;
    // 화면을 떠난 뒤였다면 지금 보낼 것이 나갈 틈만 두고 끊는다.
    if (leavingTimer.current) closeAfter(CLOSE_AFTER_FLUSH_MS);

    if (messageQueue.current.length === 0) return;
    const queued = messageQueue.current.filter(msg => msg.planId === planId);
    messageQueue.current = messageQueue.current.filter(
      msg => msg.planId !== planId,
    );
    if (queued.length === 0) return;
    wsLog(`[WS] Flushing ${queued.length} queued messages`);
    queued.forEach(msg => {
      if (msg.resent && msg.eventId && isBlockCreate(msg)) {
        resentCreates.current.set(msg.eventId, null);
      }
      sendMessageInternal(
        client,
        planId,
        msg.action,
        msg.targetName,
        msg.target,
        msg.eventId,
      );
    });
    notifyListeners({
      type: 'flushed',
      target: 'offlineEdits',
      blockIds: queued
        .filter(isBlockUpdate)
        .map(msg => String(msg.target?.blockId)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markRoomReady = useCallback((client: ProtoSyncClient, planId: string) => {
    if (readyFallbackTimer.current) {
      clearTimeout(readyFallbackTimer.current);
      readyFallbackTimer.current = null;
    }
    if (isRoomReadyRef.current || blockCheckRef.current) return;

    const needsCheck =
      hadGapRef.current &&
      messageQueue.current.some(
        msg =>
          msg.planId === planId &&
          (isBlockUpdate(msg) || (msg.resent && isBlockCreate(msg))),
      );
    hadGapRef.current = false;
    if (!needsCheck) {
      flushQueue(client, planId);
      return;
    }

    // 지워진 장소를 고치라고 보내면 서버가 이름 없는 장소를 새로 만든다.
    const check: Promise<void> = fetchBlocks(planId).then(blocks => {
      if (blockCheckRef.current !== check) return;
      blockCheckRef.current = null;
      if (blocks) {
        const blockIds = new Set(blocks.map(blockIdOf));
        const arrived: Array<{ eventId?: string; block: any }> = [];
        messageQueue.current = messageQueue.current.filter(msg => {
          if (msg.planId !== planId) return true;
          if (isBlockUpdate(msg)) {
            return blockIds.has(String(msg.target?.blockId));
          }
          if (msg.resent && isBlockCreate(msg)) {
            const block = blocks.find(b => isSameBlock(b, msg.target));
            if (block) arrived.push({ eventId: msg.eventId, block });
            return !block;
          }
          return true;
        });
        // 끊기기 전에 이미 만들어진 장소다. 답을 못 받았을 뿐이니 받은 것처럼 알린다.
        arrived.forEach(({ eventId, block }) =>
          notifyListeners({
            type: 'create',
            target: 'timetableplaceblock',
            data: { timeTablePlaceBlockDtos: [block] },
            eventId,
          }),
        );
      }
      flushQueue(client, planId);
    });
    blockCheckRef.current = check;
  }, [flushQueue]);

  const getCurrentRoomId = useCallback(() => currentPlanId.current, []);

  const subscribeToMessages = useCallback((callback: (msg: any) => void) => {
    messageListeners.current.add(callback);
  }, []);

  const unsubscribeFromMessages = useCallback((callback: (msg: any) => void) => {
    messageListeners.current.delete(callback);
  }, []);

  const notifyListeners = (message: any) => {
    messageListeners.current.forEach(listener => listener(message));
  };

  const connect = useCallback(async (planId: string) => {
    if (leavingTimer.current) {
      clearTimeout(leavingTimer.current);
      leavingTimer.current = null;
    }
    if (isConnectingRef.current && currentPlanId.current === planId) {
      return;
    }
    if (stompClient.current && stompClient.current.active) {
      if (currentPlanId.current === planId) return; 
      disconnect();
    }

    // 다른 방으로 옮기면 이전 방 앞으로 쌓인 미전송분은 버린다.
    messageQueue.current = messageQueue.current.filter(
      msg => msg.planId === planId,
    );

    const generation = ++connectGenerationRef.current;

    isConnectingRef.current = true;
    isRoomReadyRef.current = false;
    currentPlanId.current = planId;
    lastPlanIdRef.current = planId;
    setOnlineUsers([]);

    const token = await ensureFreshAccessToken();

    if (generation !== connectGenerationRef.current) {
      return;
    }

    const client = createProtoSyncClient({
      baseUrl: resolveApiUrl(''),
      token: token ?? '',
      getToken: ensureFreshAccessToken,
      roomId: String(planId),
      onLog: wsLog,

      onConnect: () => {
        if (generation !== connectGenerationRef.current) return;
        isConnectingRef.current = false;
        wsLog('[proto] 방 입장 완료:', planId);
        // 화면은 연결됐다고 하면 일정을 새로 받는다. 쌓인 변경을 보낸 뒤에 알려야
        // 내가 바꾼 것이 옛 모습으로 잠깐 돌아가지 않는다.
        const announce = () => {
          if (generation !== connectGenerationRef.current) return;
          if (client.connected) setIsConnected(true);
        };
        if (blockCheckRef.current) void blockCheckRef.current.then(announce);
        else announce();

        // presence가 늦게 오거나 혼자 있는 방이면 안 올 수도 있다. 큐를 붙잡아 두지 않는다.
        if (readyFallbackTimer.current) {
          clearTimeout(readyFallbackTimer.current);
        }
        readyFallbackTimer.current = setTimeout(() => {
          if (generation !== connectGenerationRef.current) return;
          markRoomReady(client, planId);
        }, ROOM_READY_FALLBACK_MS);
      },

      onSync: (body: any) => {
        if (generation !== connectGenerationRef.current) return;
        wsLog('[Data Recv]', body);
        if (
          body.action === 'create' &&
          body.entity === 'timetableplaceblock' &&
          resentCreates.current.has(body.eventId)
        ) {
          const block = body.timeTablePlaceBlockDtos?.[0];
          const firstId = resentCreates.current.get(body.eventId);
          if (block && firstId && firstId !== blockIdOf(block)) {
            // 옛 연결에 남아 있던 것이 뒤늦게 도착해 같은 장소가 또 만들어졌다.
            sendMessageInternal(client, planId, 'delete', body.entity, {
              blockId: block.blockId,
              timeTableId: block.timeTableId,
            });
            return;
          }
          if (block) resentCreates.current.set(body.eventId, blockIdOf(block));
        }
        notifyListeners({
          type: body.action,
          target: body.entity,
          data: body,
          eventId: body.eventId,
        });
      },

      onPresence: (payload: any) => {
        if (generation !== connectGenerationRef.current) return;
        wsLog('[Presence]:', payload);
        if (payload?.users) {
          setOnlineUsers(normalizePresenceUsers(payload.users));
        }
        markRoomReady(client, planId);
      },

      onDisconnect: (unconfirmed: OutgoingMessage[] = []) => {
        if (generation !== connectGenerationRef.current) return;
        if (unconfirmed.length > 0) {
          messageQueue.current = [
            ...unconfirmed.map(msg => ({ ...msg, resent: true })),
            ...messageQueue.current,
          ];
          if (leavingTimer.current) closeAfter(MAX_LEAVING_MS);
        }
        isConnectingRef.current = false;
        wsLog('WebSocket Connection Closed');
        setIsConnected(false);
        undoGroups.reset();

        isRoomReadyRef.current = false;
        hadGapRef.current = true;
        blockCheckRef.current = null;
        if (readyFallbackTimer.current) {
          clearTimeout(readyFallbackTimer.current);
          readyFallbackTimer.current = null;
        }
      },
    });

    stompClient.current = client;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = useCallback(() => {
    if (leavingTimer.current) {
      clearTimeout(leavingTimer.current);
      leavingTimer.current = null;
    }
    connectGenerationRef.current += 1;
    isConnectingRef.current = false;
    isRoomReadyRef.current = false;
    hadGapRef.current = true;
    blockCheckRef.current = null;
    if (readyFallbackTimer.current) {
      clearTimeout(readyFallbackTimer.current);
      readyFallbackTimer.current = null;
    }

    // proto 클라이언트는 자기 소켓을 직접 닫는다. 예전 SockJS처럼 밖에서 붙잡을 것이 없다.
    const client = stompClient.current;
    stompClient.current = null;
    try {
      client?.deactivate();
    } catch (e) {
      console.warn('[WS] 소켓 종료 실패:', e);
    }

    setIsConnected(false);
    setOnlineUsers([]);
    currentPlanId.current = null;
    undoGroups.reset();

  }, [undoGroups]);

  const leaveRoom = useCallback(() => {
    const planId = currentPlanId.current;
    const hasUnsent =
      !!stompClient.current?.active &&
      messageQueue.current.some(msg => msg.planId === planId);
    if (!hasUnsent) {
      if (stompClient.current?.hasUnconfirmed) {
        if (!leavingTimer.current) closeAfter(CLOSE_AFTER_FLUSH_MS);
        return;
      }
      disconnect();
      return;
    }
    if (!leavingTimer.current) closeAfter(MAX_LEAVING_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disconnect]);

  const sendMessageInternal = (
    client: ProtoSyncClient,
    planId: string | number,
    action: string,
    targetName: string,
    target: any,
    eventId?: string,
  ) => {
    if (!client || !client.connected) {
      console.warn('[WS] Cannot publish — STOMP client is not connected.');
      return;
    }

    let payload: any = {};
    const destination = `/app/${planId}`;

    if (action === 'undo' || action === 'redo') {
      client.publish({
        destination,
        body: JSON.stringify({ action }),
      });
      return;
    }

    switch (targetName) {
      case 'timetableplaceblock':
        payload = {
          entity: 'timetableplaceblock',
          action: action,
          timeTablePlaceBlockDtos: Array.isArray(target) ? target : [target],
        };
        break;
      case 'timetable':
        payload = {
          entity: 'timetable',
          action: action,
          timeTableDtos: Array.isArray(target) ? target : [target],
        };
        break;
      case 'plan':
        payload = {
          entity: 'plan',
          action: action,
          planDtos: Array.isArray(target) ? target : [target],
        };
        break;
      case 'planchecklistitem':
        payload = createPlanChecklistSyncMessage(action as 'create' | 'update' | 'delete', target);
        break;
      default:
        payload = {
          entity: targetName,
          action: action,
          target,
        };
    }

    if (eventId) {
      payload.eventId = eventId;
    } else {
      payload.eventId = `app-auto-${Date.now()}-${Math.floor(
        Math.random() * 1000,
      )}`;
    }

    wsLog(`[WS Send] Dest: ${destination}`, JSON.stringify(payload));

    // 날짜는 다시 보내면 두 번 생길 수 있어 간직하지 않는다.
    const canResend = !(action === 'create' && targetName === 'timetable');
    const receipt: OutgoingMessage = {
      planId: String(planId),
      action,
      targetName,
      target,
      eventId: payload.eventId,
    };
    client.publish({
      destination: destination,
      body: JSON.stringify(payload),
      ...(canResend ? { receipt } : {}),
    });
  };

  const sendOne = useCallback((
    action: string,
    targetName: string,
    target: any,
    eventId?: string,
  ) => {
    const planId = currentPlanId.current;
    const client = stompClient.current;

    if (!client || !client.connected || !planId || !isRoomReadyRef.current) {
      // disconnect 직후 도착한 지연 전송은 currentPlanId가 비어 있으므로
      // 마지막 접속 방으로 귀속시킨다. 귀속할 방이 없으면 버린다.
      const targetPlanId = planId ?? lastPlanIdRef.current;
      if (!targetPlanId) {
        wsLog('[WS] Dropping message — no room to attribute:', action, targetName);
        return;
      }
      wsLog('[WS] Room not ready — queuing message:', action, targetName);
      messageQueue.current.push({
        planId: targetPlanId,
        action,
        targetName,
        target,
        eventId,
      });
      if (messageQueue.current.length > MAX_QUEUED_MESSAGES) {
        const dropped = messageQueue.current.length - MAX_QUEUED_MESSAGES;
        messageQueue.current = messageQueue.current.slice(dropped);
        console.warn(`[WS] Queue overflow — dropped ${dropped} oldest messages.`);
      }
      return;
    }

    sendMessageInternal(client, planId, action, targetName, target, eventId);
  }, []);

  const sendMessage = useCallback((
    action: string,
    targetName: string,
    target: any,
    eventId?: string,
  ) => {
    let count = 1;
    if (action === 'undo') count = undoGroups.takeUndo();
    else if (action === 'redo') count = undoGroups.takeRedo();
    else undoGroups.sent();

    for (let i = 0; i < count; i += 1) {
      sendOne(action, targetName, target, eventId);
    }
  }, [sendOne, undoGroups]);

  const noteServerEdit = undoGroups.serverEdited;

  useEffect(() => {

    return () => {
      disconnect();
    };
  }, [disconnect]);

  const contextValue = useMemo(() => ({
    isConnected,
    onlineUsers,
    connect,
    disconnect,
    leaveRoom,
    getCurrentRoomId,
    sendMessage,
    noteServerEdit,
    subscribeToMessages,
    unsubscribeFromMessages,
  }), [
    isConnected,
    onlineUsers,
    connect,
    disconnect,
    leaveRoom,
    getCurrentRoomId,
    sendMessage,
    noteServerEdit,
    subscribeToMessages,
    unsubscribeFromMessages,
  ]);

  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
};
