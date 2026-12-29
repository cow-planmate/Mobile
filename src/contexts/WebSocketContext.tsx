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
import {
  findUnsentPlanId,
  loadUnsentEdits,
} from '../utils/unsentEditsStorage';

const ROOM_READY_FALLBACK_MS = 2000;


// 연결이 오래 끊겨 있어도 큐가 무한정 자라지 않도록 상한을 둔다.
const MAX_QUEUED_MESSAGES = 500;

const MAX_PREFETCHED_AVATARS = 200;

/** 화면을 떠난 뒤 다시 연결되기를 기다리는 가장 긴 시간. */
const MAX_LEAVING_MS = 10 * 60 * 1000;
/** 보낸 뒤 새 장소의 번호를 받아 이어서 바꾼 것까지 보낼 틈. */
const CLOSE_AFTER_FLUSH_MS = 3000;

const BLOCK_CHECK_TIMEOUT_MS = 5000;

/** 지금 서버에 있는 날짜와 장소들. 물어보지 못하면 null을 준다. */
const fetchSaved = async (
  planId: string,
): Promise<{
  blocks: any[];
  timetables: any[];
  planName?: string;
} | null> => {
  try {
    const { data } = await axios.get(
      resolveApiUrl(`/api/plan/${planId}/complete`),
      { timeout: BLOCK_CHECK_TIMEOUT_MS },
    );
    if (!Array.isArray(data?.placeBlocks)) return null;
    return {
      blocks: data.placeBlocks,
      timetables: data.timetables ?? [],
      planName: data.planFrame?.planName,
    };
  } catch {
    return null;
  }
};

const blockIdOf = (block: any) =>
  String(block.blockId ?? block.timetablePlaceBlockId ?? block.id);

export interface OutgoingMessage {
  planId: string;
  action: string;
  targetName: string;
  target: any;
  eventId?: string;
  /** 한 번 보냈지만 서버가 받았는지 모르는 채 끊겨 다시 보내는 것. */
  resent?: boolean;
  /** 바꾼 때. 끊겼다 이어진 뒤에도 한 동작에서 나온 것끼리 묶어 되돌린다. */
  sentAt: number;
  /** 되돌리기·다시 실행을 한 번 눌러 여러 개가 나갈 때 그 첫 번째. */
  isPress?: boolean;
}

/** 서버가 받았는지 모르는 채 되돌린 변경. 받은 것이 드러나면 inverse로 원래대로 돌린다. */
export interface RevertedEdit {
  message: OutgoingMessage;
  /** 새 장소를 되돌린 것이면 만들어진 번호를 알아야 지울 수 있어 비워 둔다. */
  inverse?: { action: string; target: any };
}

const isSameValue = (a: any, b: any) =>
  /^\d\d:\d\d/.test(String(a)) && /^\d\d:\d\d/.test(String(b))
    ? String(a).slice(0, 5) === String(b).slice(0, 5)
    : (a ?? '') === (b ?? '');

const isHistory = (msg: { action: string }) =>
  msg.action === 'undo' || msg.action === 'redo';

const isBlockCreate = (msg: { action: string; targetName: string }) =>
  msg.action === 'create' && msg.targetName === 'timetableplaceblock';

const timetableIdOf = (timetable: any) =>
  String(timetable.timeTableId ?? timetable.timetableId);

const isTimetable = (msg: { targetName: string }) =>
  msg.targetName === 'timetable';

const dtosOf = (msg: { target: any }): any[] =>
  Array.isArray(msg.target) ? msg.target : [msg.target];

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
  /** 끊긴 동안 쌓인 변경들. 일정 이름은 화면에서 따로 다루므로 뺀다. */
  getUnsentEdits: () => OutgoingMessage[];
  /** 쌓인 변경을 앞서 받아 둔 것으로 바꾼다. 이미 보내기 시작했으면 false를 준다. */
  setUnsentEdits: (
    edits: OutgoingMessage[],
    reverted?: RevertedEdit[],
  ) => boolean;
  /** 앱이 꺼져도 남겨야 할 변경. 보냈지만 서버가 받았는지 모르는 것까지 준다. 들어간 방이 없으면 null. */
  getEditsToKeep: () => { planId: string; messages: OutgoingMessage[] } | null;
  /** 보내지 못한 변경이 늘거나 줄 때 부른다. 돌려준 함수를 부르면 그만 받는다. */
  subscribeToUnsentChanges: (callback: () => void) => () => void;
  /** 앱이 꺼지기 전에 보내지 못한 변경이 있으면 화면을 열지 않아도 마저 보낸다. */
  resumeUnsentEdits: () => Promise<void>;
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
  /** 다시 보낸 새 장소·날짜(eventId)와 처음 받은 번호. 두 번 만들어지면 나중 것을 지운다. */
  const revertedEdits = useRef(new Map<string, RevertedEdit>());
  const resentCreates = useRef(new Map<string, string | null>());

  const undoGroups = useRef(createUndoGroups()).current;

  /** 기기에 적어 두었던 변경을 읽어 와 아직 보내지 않은 일정. */
  const restoredPlanIdRef = useRef<string | null>(null);
  /** 기기에 적어 둔 변경을 이미 읽어 온 일정. */
  const loadedPlanIdRef = useRef<string | null>(null);
  /** 기기에 적어 두었던 변경을 다시 보내고 서버가 받기를 기다리는 일정. */
  const resumingPlanIdRef = useRef<string | null>(null);
  const unsentListeners = useRef(new Set<() => void>());
  const notifyUnsentChange = () =>
    unsentListeners.current.forEach(listener => listener());

  /** 서버의 되돌리기 기록은 접속마다 새로 시작한다. 이번 접속에서 보낼 것만으로 다시 센다. */
  const recountUndoGroups = (messages: OutgoingMessage[]) => {
    undoGroups.reset();
    messages.forEach(msg => {
      if (!isHistory(msg)) undoGroups.sent(msg.sentAt);
      else if (msg.isPress && msg.action === 'undo') undoGroups.takeUndo();
      else if (msg.isPress) undoGroups.takeRedo();
    });
  };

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
    notifyUnsentChange();
    // 화면을 떠난 뒤였다면 지금 보낼 것이 나갈 틈만 두고 끊는다.
    if (leavingTimer.current) closeAfter(CLOSE_AFTER_FLUSH_MS);

    if (messageQueue.current.length === 0) return;
    const queued = messageQueue.current.filter(msg => msg.planId === planId);
    messageQueue.current = messageQueue.current.filter(
      msg => msg.planId !== planId,
    );
    if (queued.length === 0) return;
    wsLog(`[WS] Flushing ${queued.length} queued messages`);
    if (restoredPlanIdRef.current === planId) resumingPlanIdRef.current = planId;
    restoredPlanIdRef.current = null;
    recountUndoGroups(queued);
    queued.forEach(msg => {
      if (msg.resent && msg.eventId && msg.action === 'create') {
        resentCreates.current.set(msg.eventId, null);
      }
      sendMessageInternal(
        client,
        planId,
        msg.action,
        msg.targetName,
        msg.target,
        msg.eventId,
        msg,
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

  /** 되돌린 뒤에 그 장소를 누가 또 바꾸면, 원래대로 돌릴 때 그것을 지우지 않게 맞춘다. */
  const noteBlockEdits = (action: string, dtos: any[]) => {
    dtos.forEach(dto => {
      if (dto?.blockId === null || dto?.blockId === undefined) return;
      revertedEdits.current.forEach(({ message, inverse }, eventId) => {
        if (String(message.target.blockId) !== String(dto.blockId)) return;
        if (action === 'delete') revertedEdits.current.delete(eventId);
        else if (action === 'update' && inverse) {
          inverse.target = {
            ...inverse.target,
            ...dto,
            blockId: inverse.target.blockId,
          };
        }
      });
    });
  };

  /** 되돌렸는데 끊긴 사이 서버에 도착해 있던 변경을 원래대로 돌리도록 맨 앞에 넣는다. */
  const undoArrivedEdits = (planId: string, blocks: any[]) => {
    const inverses: OutgoingMessage[] = [];
    revertedEdits.current.forEach(({ message, inverse }, eventId) => {
      if (message.planId !== planId) return;
      if (Date.now() - message.sentAt > MAX_LEAVING_MS) {
        revertedEdits.current.delete(eventId);
        return;
      }
      const { action, target } = message;
      const block = blocks.find(b => blockIdOf(b) === String(target.blockId));
      let undoing = inverse;
      if (action === 'create') {
        const made = blocks.find(b => isSameBlock(b, target));
        if (!made) return;
        undoing = {
          action: 'delete',
          target: { blockId: made.blockId, timeTableId: target.timeTableId },
        };
      } else if (action === 'delete') {
        if (block) return;
        // 같은 장소를 여러 번 지웠다 되돌렸어도 한 번만 되살린다.
        noteBlockEdits('delete', [target]);
        // 되살린 장소는 번호가 바뀐다. 이어서 고친 것은 만들 때 함께 담는다.
        undoing = inverse && {
          ...inverse,
          target: messageQueue.current
            .filter(
              msg =>
                isBlockUpdate(msg) &&
                String(msg.target.blockId) === String(target.blockId),
            )
            .reduce(
              (dto, msg) => ({ ...dto, ...msg.target, blockId: null }),
              inverse.target,
            ),
        };
      } else {
        const hasArrived =
          block &&
          Object.keys(target).every(
            key =>
              key === 'blockId' ||
              key === 'timeTableId' ||
              isSameValue(block[key], target[key]),
          );
        if (!hasArrived) return;
      }
      revertedEdits.current.delete(eventId);
      if (!undoing) return;
      inverses.push({
        ...undoing,
        planId,
        targetName: message.targetName,
        sentAt: message.sentAt,
      });
    });
    // 나중에 바꾼 것부터 거꾸로 돌려야 처음 모습이 된다.
    messageQueue.current.unshift(...inverses.reverse());
  };

  const markRoomReady = useCallback((client: ProtoSyncClient, planId: string) => {
    if (readyFallbackTimer.current) {
      clearTimeout(readyFallbackTimer.current);
      readyFallbackTimer.current = null;
    }
    if (isRoomReadyRef.current || blockCheckRef.current) return;

    const needsCheck =
      hadGapRef.current &&
      (revertedEdits.current.size > 0 ||
      messageQueue.current.some(
        msg =>
          msg.planId === planId &&
          (isBlockUpdate(msg) ||
            (msg.resent && isBlockCreate(msg)) ||
            (isTimetable(msg) && msg.action === 'create')),
      ));
    hadGapRef.current = false;
    if (!needsCheck) {
      flushQueue(client, planId);
      return;
    }

    // 지워진 장소를 고치라고 보내면 서버가 이름 없는 장소를 새로 만든다.
    const check: Promise<void> = fetchSaved(planId).then(saved => {
      if (blockCheckRef.current !== check) return;
      blockCheckRef.current = null;
      if (saved) {
        const { blocks, timetables } = saved;
        undoArrivedEdits(planId, blocks);
        const blockIds = new Set(blocks.map(blockIdOf));
        // 이번에 다른 날로 옮기거나 지울 날짜는 비는 자리이니 있는 것으로 치지 않는다.
        const vacating = new Set(
          messageQueue.current
            .filter(
              msg =>
                msg.planId === planId &&
                isTimetable(msg) &&
                msg.action !== 'create',
            )
            .flatMap(msg =>
              dtosOf(msg).filter(dto => msg.action === 'delete' || dto.date),
            )
            .map(timetableIdOf),
        );
        const filledIds = new Set(blocks.map(timetableIdOf));
        const savedDays = new Map<string, any>();
        /** 같은 날짜가 둘일 때 나중에 생긴 빈 날짜. */
        const spareDays = new Map<string, any>();
        timetables
          .filter(timetable => !vacating.has(timetableIdOf(timetable)))
          .sort(
            (a, b) =>
              Number(filledIds.has(timetableIdOf(b))) -
                Number(filledIds.has(timetableIdOf(a))) ||
              Number(timetableIdOf(a)) - Number(timetableIdOf(b)),
          )
          .forEach(timetable => {
            const date = String(timetable.date).slice(0, 10);
            if (!savedDays.has(date)) savedDays.set(date, timetable);
            else if (!filledIds.has(timetableIdOf(timetable))) {
              spareDays.set(date, timetable);
            }
          });
        const duplicatedDays: any[] = [];
        const arrived: Array<{ eventId?: string; block: any }> = [];
        const arrivedDays: any[] = [];
        messageQueue.current = messageQueue.current.flatMap(msg => {
          if (
            msg.planId !== planId ||
            !isTimetable(msg) ||
            msg.action !== 'create'
          ) {
            return [msg];
          }
          const missing = dtosOf(msg).filter(dto => {
            const day = savedDays.get(String(dto.date).slice(0, 10));
            if (day) arrivedDays.push(day);
            // 내가 보낸 것이 끊긴 사이 도착했는데 다른 사람도 같은 날짜를 늘렸다.
            const spare = spareDays.get(String(dto.date).slice(0, 10));
            if (spare && msg.resent) {
              duplicatedDays.push({
                ...dto,
                timeTableId: spare.timeTableId ?? spare.timetableId,
              });
            }
            return !day;
          });
          if (missing.length > 0) return [{ ...msg, target: missing }];
          // 먼저 보냈던 것이 뒤늦게 도착해 같은 날짜가 또 만들어지면 지운다.
          if (msg.resent && msg.eventId) {
            const ids = dtosOf(msg).map(dto =>
              timetableIdOf(savedDays.get(String(dto.date).slice(0, 10))),
            );
            resentCreates.current.set(msg.eventId, ids.join());
          }
          return [];
        });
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
        if (duplicatedDays.length > 0) {
          messageQueue.current.push({
            planId,
            action: 'delete',
            targetName: 'timetable',
            target: duplicatedDays,
            sentAt: Date.now(),
          });
        }
        // 그사이 다른 사람이 같은 날짜를 늘렸어도 그 날짜를 이어 쓴다.
        if (arrivedDays.length > 0) {
          notifyListeners({
            type: 'create',
            target: 'timetable',
            data: {
              timeTableDtos: arrivedDays.map(day => ({
                ...day,
                timeTableId: day.timeTableId ?? day.timetableId,
              })),
            },
          });
        }
      }
      flushQueue(client, planId);
    });
    blockCheckRef.current = check;
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

    if (lastPlanIdRef.current !== planId) revertedEdits.current.clear();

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

    if (loadedPlanIdRef.current !== planId) {
      const saved = await loadUnsentEdits(planId);
      if (generation !== connectGenerationRef.current) return;
      loadedPlanIdRef.current = planId;
      if (saved) {
        messageQueue.current = [
          // 적어 둔 뒤에 서버가 받았을 수도 있으니 이미 있는지 보고 보낸다.
          ...saved.messages.map(msg => ({ ...msg, resent: true })),
          ...messageQueue.current,
        ];
        hadGapRef.current = true;
        restoredPlanIdRef.current = planId;
        recountUndoGroups(messageQueue.current);
        notifyListeners({
          type: 'restored',
          target: 'offlineEdits',
          planId,
          blockSyncs: saved.blockSyncs,
          placeCreates: saved.placeCreates,
        });
      }
    }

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
          resentCreates.current.has(body.eventId)
        ) {
          const isDay = body.entity === 'timetable';
          const created: any[] =
            (isDay ? body.timeTableDtos : body.timeTablePlaceBlockDtos) ?? [];
          const ids = created.map(isDay ? timetableIdOf : blockIdOf).join();
          const firstIds = resentCreates.current.get(body.eventId);
          if (ids && firstIds && firstIds !== ids) {
            // 옛 연결에 남아 있던 것이 뒤늦게 도착해 같은 것이 또 만들어졌다.
            sendMessageInternal(
              client,
              planId,
              'delete',
              body.entity,
              isDay
                ? created
                : created.map(({ blockId, timeTableId }) => ({
                    blockId,
                    timeTableId,
                  })),
            );
            return;
          }
          if (ids) resentCreates.current.set(body.eventId, ids);
        }
        const reverted = revertedEdits.current.get(body.eventId);
        revertedEdits.current.delete(body.eventId);
        if (
          body.entity === 'timetableplaceblock' &&
          (!reverted || body.action === 'delete')
        ) {
          noteBlockEdits(body.action, body.timeTablePlaceBlockDtos ?? []);
        }
        if (reverted?.message.action === 'create') {
          sendMessageInternal(
            client,
            planId,
            'delete',
            body.entity,
            (body.timeTablePlaceBlockDtos ?? []).map(
              ({ blockId, timeTableId }: any) => ({ blockId, timeTableId }),
            ),
          );
          return;
        }
        notifyListeners({
          type: body.action,
          target: body.entity,
          data: body,
          eventId: body.eventId,
        });
        if (reverted?.inverse) {
          const { action, target } = reverted.inverse;
          sendMessageInternal(client, planId, action, body.entity, target);
        }
      },

      onPresence: (payload: any) => {
        if (generation !== connectGenerationRef.current) return;
        wsLog('[Presence]:', payload);
        if (payload?.users) {
          setOnlineUsers(normalizePresenceUsers(payload.users));
        }
        markRoomReady(client, planId);
      },

      onConfirmed: () => {
        notifyUnsentChange();
        if (resumingPlanIdRef.current !== planId || client.hasUnconfirmed) {
          return;
        }
        resumingPlanIdRef.current = null;
        void fetchSaved(planId).then(saved =>
          notifyListeners({
            type: 'resumed',
            target: 'offlineEdits',
            planName: saved?.planName,
          }),
        );
      },

      onDisconnect: (unconfirmed: OutgoingMessage[] = []) => {
        if (generation !== connectGenerationRef.current) return;
        if (unconfirmed.length > 0) {
          messageQueue.current = [
            ...unconfirmed.map(msg => ({ ...msg, resent: true })),
            ...messageQueue.current,
          ];
          if (leavingTimer.current) closeAfter(MAX_LEAVING_MS);
          notifyUnsentChange();
        }
        isConnectingRef.current = false;
        wsLog('WebSocket Connection Closed');
        setIsConnected(false);
        recountUndoGroups(
          messageQueue.current.filter(msg => msg.planId === planId),
        );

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
      ((revertedEdits.current.size > 0 && !isRoomReadyRef.current) ||
        messageQueue.current.some(msg => msg.planId === planId));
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
    { sentAt, isPress }: Pick<OutgoingMessage, 'sentAt' | 'isPress'> = {
      sentAt: Date.now(),
    },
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
        receipt: {
          planId: String(planId),
          action,
          targetName,
          target,
          sentAt,
          isPress,
        },
      });
      return;
    }

    switch (targetName) {
      case 'timetableplaceblock':
        noteBlockEdits(action, Array.isArray(target) ? target : [target]);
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

    const receipt: OutgoingMessage = {
      planId: String(planId),
      action,
      targetName,
      target,
      eventId: payload.eventId,
      sentAt,
    };
    client.publish({
      destination: destination,
      body: JSON.stringify(payload),
      receipt,
    });
    notifyUnsentChange();
  };

  const sendOne = useCallback((
    action: string,
    targetName: string,
    target: any,
    eventId?: string,
    isPress?: boolean,
  ) => {
    const sentAt = Date.now();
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
        sentAt,
        isPress,
      });
      if (messageQueue.current.length > MAX_QUEUED_MESSAGES) {
        const dropped = messageQueue.current.length - MAX_QUEUED_MESSAGES;
        messageQueue.current = messageQueue.current.slice(dropped);
        console.warn(`[WS] Queue overflow — dropped ${dropped} oldest messages.`);
      }
      notifyUnsentChange();
      return;
    }

    sendMessageInternal(client, planId, action, targetName, target, eventId, {
      sentAt,
      isPress,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      sendOne(
        action,
        targetName,
        target,
        eventId,
        isHistory({ action }) && i === 0,
      );
    }
  }, [sendOne, undoGroups]);

  const getUnsentEdits = useCallback(
    () =>
      messageQueue.current.filter(
        msg =>
          msg.planId === currentPlanId.current && msg.targetName !== 'plan',
      ),
    [],
  );

  const setUnsentEdits = useCallback((
    edits: OutgoingMessage[],
    reverted: RevertedEdit[] = [],
  ) => {
    const planId = currentPlanId.current;
    if (!planId || isRoomReadyRef.current) return false;
    const others = messageQueue.current.filter(
      msg => msg.planId !== planId || msg.targetName === 'plan',
    );
    messageQueue.current = [...edits, ...others].sort(
      (a, b) => a.sentAt - b.sentAt,
    );
    recountUndoGroups(messageQueue.current.filter(msg => msg.planId === planId));
    reverted.forEach(edit => {
      if (edit.message.eventId) {
        revertedEdits.current.set(edit.message.eventId, edit);
      }
    });
    // 다시 실행해 보낼 것으로 돌아온 변경은 되돌린 것이 아니다.
    edits.forEach(msg => revertedEdits.current.delete(msg.eventId ?? ''));
    notifyUnsentChange();
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getEditsToKeep = useCallback(() => {
    const planId = currentPlanId.current;
    // 적어 둔 것을 읽기 전이면 빈 것으로 덮어쓰게 된다.
    if (!planId || loadedPlanIdRef.current !== planId) return null;
    return {
      planId,
      messages: [
        ...(stompClient.current?.unconfirmed ?? []),
        ...messageQueue.current,
      ].filter((msg: OutgoingMessage) => msg.planId === planId),
    };
  }, []);

  const subscribeToUnsentChanges = useCallback((callback: () => void) => {
    unsentListeners.current.add(callback);
    return () => {
      unsentListeners.current.delete(callback);
    };
  }, []);

  const resumeUnsentEdits = useCallback(async () => {
    if (currentPlanId.current) return;
    const planId = await findUnsentPlanId();
    if (!planId || currentPlanId.current) return;
    void connect(planId);
    // 화면을 떠난 뒤 남은 것을 보내는 것과 같다. 그 일정을 열면 그대로 이어 쓴다.
    closeAfter(MAX_LEAVING_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connect]);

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
    getUnsentEdits,
    setUnsentEdits,
    getEditsToKeep,
    subscribeToUnsentChanges,
    resumeUnsentEdits,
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
    getUnsentEdits,
    setUnsentEdits,
    getEditsToKeep,
    subscribeToUnsentChanges,
    resumeUnsentEdits,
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
