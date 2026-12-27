import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { resolveApiUrl } from '../utils/apiUrl';
import { FCM_STORAGE_KEYS } from '../constants/storageKeys';
import { useNotificationPermission } from './useNotificationPermission';

/**
 * 알림이 어떻게 도착했는지.
 *
 * 'arrived'는 앱을 보고 있는 중에 온 것이라 화면에 뜨지 않는다 — 알릴 자리를
 * 직접 만들어야 한다. 'opened'는 사용자가 알림을 눌러 들어온 것이므로,
 * 목록만 새로 받고 끝내면 아무 일도 안 일어난 것처럼 보인다.
 */
export type InvitationPushOrigin = 'arrived' | 'opened';

interface UseFcmNotificationsParams {
  enabled: boolean;
  onInvitationPush?: (
    origin: InvitationPushOrigin,
    kind: InvitationPushKind,
  ) => void | Promise<void>;
}

const [FCM_TOKEN_STORAGE_KEY, FCM_TOKEN_LAST_SYNCED_KEY] = FCM_STORAGE_KEYS;
export const IS_FCM_RUNTIME_ENABLED = true;

const SEEN_MESSAGE_ID_LIMIT = 200;

const fcmLog = (...args: unknown[]) => {
  if (__DEV__) {
    console.log(...args);
  }
};

const getMessaging = () => {
  try {
    return require('@react-native-firebase/messaging').default;
  } catch (error) {
    fcmLog('[FCM] 메시징 네이티브 모듈을 사용할 수 없습니다:', error);
    return null;
  }
};

/**
 * 협업 알림의 갈래.
 *
 * 'request'는 아직 내가 답해야 하는 것(초대·편집 권한 요청)이라 알림함으로 간다.
 * 'result'는 내가 보낸 요청에 상대가 답한 것이라 알림함에는 아무것도 없다 —
 * 바뀐 것은 내 일정 쪽이다. 둘을 뭉뚱그리면 눌렀을 때 빈 알림함이 열린다.
 *
 * 'friendRequest'는 답할 친구 요청, 'friendAccepted'는 상대가 받아 준 친구 요청,
 * 'message'는 새 쪽지다. 문구로는 짐작하지 않고 서버가 보낸 타입으로만 가린다.
 */
export type InvitationPushKind =
  | 'request'
  | 'result'
  | 'friendRequest'
  | 'friendAccepted'
  | 'message';

// 서버가 타입을 실어 보내면 그것을 우선 신뢰한다. 문구 매칭은 타입이 없는
// 메시지에 대한 폴백일 뿐이라, 범용 단어까지 넣으면 오탐이 늘어난다.
const INVITATION_DATA_KEYS = ['type', 'notificationType', 'eventType'];

const REQUEST_TYPES = new Set([
  'invite',
  'invitation',
  'request',
  'collaboration',
  'collaboration_request',
  'collaboration-request',
  // 알림 서버(Notification)가 보내는 이름
  'notification_type_plan_invited',
  'notification_type_plan_edit_access_requested',
]);

const RESULT_TYPES = new Set([
  'requestresult',
  'request_result',
  'collaboration_result',
  'notification_type_plan_request_accepted',
  'notification_type_plan_request_rejected',
]);

const SOCIAL_KINDS = new Map<string, InvitationPushKind>([
  ['notification_type_friend_requested', 'friendRequest'],
  ['notification_type_friend_request_accepted', 'friendAccepted'],
  ['notification_type_chat_message_received', 'message'],
]);

const REQUEST_HINTS = [
  'invite',
  'invitation',
  'collaboration',
  '초대',
  '편집 권한',
  '함께 편집',
];

/**
 * 결과 알림을 문구로 잡는 근거.
 *
 * Backend-v2가 FCM에 제목·본문만 실어 보내 data가 비어 있다. 다행히 문구는
 * 서버가 고정 형식으로 만든다 — 제목 "요청 수락"/"요청 거절", 본문
 * "…님이 '…' 관련 요청을 수락했습니다."(CollaborationRequestService).
 * 서버가 data.type을 실어 보내기 시작하면 위 RESULT_TYPES가 먼저 걸려
 * 이 목록은 쓰이지 않는다.
 */
const RESULT_HINTS = [
  '요청 수락',
  '요청 거절',
  '요청을 수락',
  '요청을 거절',
];

const resolveDeclaredType = (data: Record<string, unknown>): string | null => {
  for (const key of INVITATION_DATA_KEYS) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim().toLowerCase();
    }
  }
  return null;
};

export const classifyInvitationPush = (
  remoteMessage: any,
): InvitationPushKind | null => {
  const data = (remoteMessage?.data || {}) as Record<string, unknown>;

  const declaredType = resolveDeclaredType(data);
  if (declaredType) {
    if (RESULT_TYPES.has(declaredType)) return 'result';
    if (REQUEST_TYPES.has(declaredType)) return 'request';
    return SOCIAL_KINDS.get(declaredType) ?? null;
  }

  const notificationText = [
    remoteMessage?.notification?.title,
    remoteMessage?.notification?.body,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const joined = Object.values(data)
    .join(' ')
    .toLowerCase()
    .concat(' ', notificationText);

  // 결과를 먼저 본다. 두 목록은 겹치지 않지만, 겹치는 문구가 생기면
  // 답할 것이 없는 결과가 알림함을 여는 쪽으로 새는 편이 더 나쁘다.
  if (RESULT_HINTS.some((hint: string) => joined.includes(hint))) {
    return 'result';
  }
  return REQUEST_HINTS.some((hint: string) => joined.includes(hint))
    ? 'request'
    : null;
};

export const isInvitationMessage = (remoteMessage: any): boolean =>
  classifyInvitationPush(remoteMessage) !== null;

const syncFcmToken = async (token: string, force: boolean = false) => {
  try {
    if (!force) {
      const lastSynced = await AsyncStorage.getItem(FCM_TOKEN_LAST_SYNCED_KEY);
      if (lastSynced === token) {
        return;
      }
    }

    await axios.post(resolveApiUrl('/api/user/fcm-token'), {
      fcmToken: token,
    });
    await AsyncStorage.setItem(FCM_TOKEN_LAST_SYNCED_KEY, token);
    fcmLog('[FCM] 백엔드로 토큰 동기화 완료');
  } catch (error) {
    fcmLog('[FCM] 토큰 동기화 실패 또는 건너뜀:', error);
  }
};

export function useFcmNotifications({
  enabled,
  onInvitationPush,
}: UseFcmNotificationsParams) {
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const onInvitationPushRef = useRef(onInvitationPush);
  // 허용은 안내 창(NotificationGuide)과 알림 화면에서 묻는다. 여기서는 켜지면 기기를 등록한다.
  const isPermissionOn = useNotificationPermission();

  useEffect(() => {
    onInvitationPushRef.current = onInvitationPush;
  }, [onInvitationPush]);

  useEffect(() => {
    if (!enabled || !isPermissionOn) {
      return;
    }

    let unsubscribeOnMessage: (() => void) | undefined;
    let unsubscribeOnTokenRefresh: (() => void) | undefined;
    let unsubscribeOnOpen: (() => void) | undefined;
    // initialize가 await 중일 때 cleanup이 먼저 돌면 아직 등록되지 않은
    // 리스너를 해제할 수 없다. 취소 여부를 보고 등록 자체를 건너뛴다.
    let cancelled = false;

    const handleInvitationMessage = async (
      remoteMessage: any,
      origin: InvitationPushOrigin,
    ) => {
      const messageId = remoteMessage.messageId || undefined;
      if (messageId && seenMessageIdsRef.current.has(messageId)) {
        return;
      }

      if (messageId) {

        if (seenMessageIdsRef.current.size >= SEEN_MESSAGE_ID_LIMIT) {
          const oldest = seenMessageIdsRef.current.values().next().value;
          if (oldest !== undefined) {
            seenMessageIdsRef.current.delete(oldest);
          }
        }
        seenMessageIdsRef.current.add(messageId);
      }

      const callback = onInvitationPushRef.current;
      if (!callback) {
        return;
      }

      const kind = classifyInvitationPush(remoteMessage);
      if (kind) {
        await callback(origin, kind);
      }
    };

    const initialize = async () => {
      const messaging = getMessaging();
      if (!messaging) {
        return;
      }

      await messaging().registerDeviceForRemoteMessages();
      if (cancelled) return;

      const token = await messaging().getToken();
      if (cancelled) return;
      if (token) {
        await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
        fcmLog('[FCM] 토큰 발급 완료');
        await syncFcmToken(token);
        if (cancelled) return;
      }

      unsubscribeOnTokenRefresh = messaging().onTokenRefresh(
        async (newToken: string) => {
          await AsyncStorage.setItem(FCM_TOKEN_STORAGE_KEY, newToken);
          fcmLog('[FCM] 토큰 갱신 완료');
          await syncFcmToken(newToken, true);
        },
      );

      unsubscribeOnMessage = messaging().onMessage(
        async (remoteMessage: any) => {
          fcmLog('[FCM] 포그라운드 메시지 수신:', remoteMessage.data);
          await handleInvitationMessage(remoteMessage, 'arrived');
        },
      );

      unsubscribeOnOpen = messaging().onNotificationOpenedApp(
        async (remoteMessage: any) => {
          await handleInvitationMessage(remoteMessage, 'opened');
        },
      );

      // 리스너 등록 도중 취소되었으면 즉시 되돌린다.
      if (cancelled) {
        teardown();
        return;
      }

      const initialNotification = await messaging().getInitialNotification();
      if (cancelled) return;
      if (initialNotification) {
        await handleInvitationMessage(initialNotification, 'opened');
      }
    };

    const teardown = () => {
      if (unsubscribeOnMessage) {
        unsubscribeOnMessage();
        unsubscribeOnMessage = undefined;
      }

      if (unsubscribeOnTokenRefresh) {
        unsubscribeOnTokenRefresh();
        unsubscribeOnTokenRefresh = undefined;
      }

      if (unsubscribeOnOpen) {
        unsubscribeOnOpen();
        unsubscribeOnOpen = undefined;
      }
    };

    initialize().catch(error => {
      fcmLog('[FCM] 초기화 실패:', error);
    });

    return () => {
      cancelled = true;
      teardown();
    };
  }, [enabled, isPermissionOn]);
}
