import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { acceptInvitation, rejectInvitation } from '../../../api/trips';
import { useAlert } from '../../../contexts/AlertContext';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import { usePendingInvitationActions } from '../../../hooks/usePendingInvitations';
import { useFriendRequests, useRespondFriendRequest } from '../../social';
import {
  describeAccepted,
  describeRejected,
  NotificationItem,
} from '../utils/notificationItem';

/** 요청 한 건을 거절·수락 창으로 열고 답하는 일. 알림 화면과 일정 편집 화면이 함께 쓴다. */
export function useRequestDialog(onInviteAccepted?: (planId: string) => void) {
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const invitationActions = usePendingInvitationActions();
  const respondFriend = useRespondFriendRequest();
  // 스스로 받지는 않고, 이미 처리된 요청인지 볼 때만 다시 받는다.
  const friendRequests = useFriendRequests(false);

  const [dialogItem, setDialogItem] = useState<NotificationItem | null>(null);
  const [isDialogVisible, setDialogVisible] = useState(false);
  const [processing, setProcessing] = useState<{
    key: string;
    accept: boolean;
  } | null>(null);
  const processingRef = useRef(false);
  const openedKeyRef = useRef<string | null>(null);
  // 처리하는 사이 화면을 떠났으면 편집 화면으로 끌고 가지 않는다.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const send = async (item: NotificationItem, accept: boolean) => {
    if (item.kind === 'friend') {
      await respondFriend.mutateAsync({ id: item.id, accept });
      return;
    }
    await (accept ? acceptInvitation(item.id) : rejectInvitation(item.id));
    if (accept) void invalidatePlanCaches(queryClient);
    await invitationActions.remove(item.id);
  };

  /** 다른 기기에서 먼저 답한 요청인지 보고, 그렇다면 목록에서 뺀다. */
  const removeIfProcessed = async (item: NotificationItem, error: unknown) => {
    if (item.kind !== 'friend') {
      return invitationActions.removeIfProcessed(item.id, error);
    }
    // 친구 요청은 이를 알리는 오류 코드가 없어, 서버가 답한 오류일 때만 목록을 다시 받아 확인한다.
    if (!(error as { response?: unknown } | null)?.response) return false;
    const latest = await friendRequests.refetch();
    return (
      latest.isSuccess &&
      !latest.data.items.some(request => request.id === item.id)
    );
  };

  /** 처리하는 사이 다른 요청을 열었으면 그 창은 그대로 둔다. */
  const closeDialogOf = (item: NotificationItem) => {
    if (openedKeyRef.current === item.key) setDialogVisible(false);
  };

  const respond = async (item: NotificationItem, accept: boolean) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing({ key: item.key, accept });
    try {
      await send(item, accept);
      closeDialogOf(item);
      // 초대는 그 일정이 목적지라 바로 데려간다. 권한 요청은 내 일정에 편집자를 들이는 일이라 그대로 둔다.
      if (accept && item.kind === 'invite' && item.planId) {
        if (mountedRef.current) {
          setDialogVisible(false);
          onInviteAccepted?.(String(item.planId));
        }
        return;
      }
      Toast.show({
        type: 'success',
        text1: accept ? describeAccepted(item) : describeRejected(item),
      });
    } catch (error) {
      const alreadyProcessed = await removeIfProcessed(item, error);
      closeDialogOf(item);
      if (alreadyProcessed) {
        Toast.show({ type: 'info', text1: '이미 처리된 요청이에요' });
        return;
      }
      showAlert({
        title: accept ? '요청을 수락하지 못했어요' : '요청을 거절하지 못했어요',
        message: '인터넷 연결을 확인하고 다시 시도해 주세요.',
        buttons: [
          { text: '닫기', style: 'cancel' },
          {
            text: '다시 시도',
            onPress: () => {
              openDialog(item);
              void respond(item, accept);
            },
          },
        ],
      });
    } finally {
      processingRef.current = false;
      setProcessing(null);
    }
  };

  const openDialog = (item: NotificationItem) => {
    openedKeyRef.current = item.key;
    setDialogItem(item);
    setDialogVisible(true);
  };

  return {
    item: dialogItem,
    isVisible: isDialogVisible,
    processing,
    open: openDialog,
    close: () => setDialogVisible(false),
    respond: (accept: boolean) => {
      if (dialogItem) void respond(dialogItem, accept);
    },
  };
}
