import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { acceptInvitation, rejectInvitation } from '../../../api/trips';
import { useAlert } from '../../../contexts/AlertContext';
import { invalidatePlanCaches } from '../../../hooks/planCache';
import {
  usePendingInvitationActions,
  usePendingInvitations,
} from '../../../hooks/usePendingInvitations';
import {
  turnOnNotifications,
  useNotificationPermission,
} from '../../../hooks/useNotificationPermission';
import type { AppStackParamList } from '../../../navigation/types';
import { useAuthStore } from '../../../store/useAuthStore';
import { useFriendRequests, useRespondFriendRequest } from '../../social';
import {
  describeAccepted,
  describeRejected,
  fromFriendRequest,
  fromInvitation,
  NotificationItem,
} from '../utils/notificationItem';
import NotificationScreenView, {
  NotificationTab,
} from './NotificationScreen.view';

type Props = NativeStackScreenProps<AppStackParamList, 'Notification'>;

/** 답할 일정 요청과 친구 요청을 모아 보여 주고, 한 건씩 수락하거나 거절한다. */
export default function NotificationScreen({ navigation }: Props) {
  const isLoggedIn = useAuthStore(state => !!state.user);
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const invitations = usePendingInvitations(isLoggedIn);
  const friendRequests = useFriendRequests(isLoggedIn);
  const invitationActions = usePendingInvitationActions();
  const respondFriend = useRespondFriendRequest();

  const [tab, setTab] = useState<NotificationTab>('all');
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

  const isPermissionOn = useNotificationPermission();
  const wasPermissionOnRef = useRef(isPermissionOn);
  useEffect(() => {
    // 허용 창에서 켰든 휴대폰 설정에서 켜고 돌아왔든 똑같이 알린다.
    if (wasPermissionOnRef.current === false && isPermissionOn) {
      Toast.show({ type: 'success', text1: '알림을 켰어요' });
    }
    wasPermissionOnRef.current = isPermissionOn;
  }, [isPermissionOn]);

  const handleTurnOnNotifications = () => {
    turnOnNotifications().catch(() =>
      Toast.show({
        type: 'error',
        text1: '알림을 켜지 못했어요',
        text2: '휴대폰 설정에서 알림을 켜 주세요',
      }),
    );
  };

  // 종을 누른 순간의 목록을 보여 준다. 받아 둔 것이 있으면 그것부터 보인다.
  const refetchRef = useRef(() => {});
  refetchRef.current = () => {
    // 이미 받는 중이면 그 요청을 그대로 쓴다.
    void invitations.refetch({ cancelRefetch: false });
    void friendRequests.refetch({ cancelRefetch: false });
  };
  useEffect(() => {
    if (isLoggedIn) refetchRef.current();
  }, [isLoggedIn]);

  const planItems = useMemo(
    () => invitations.data?.map(fromInvitation),
    [invitations.data],
  );
  const friendItems = useMemo(
    () => friendRequests.data?.items.map(fromFriendRequest),
    [friendRequests.data],
  );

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
          navigation.navigate('ItineraryEditor', {
            planId: String(item.planId),
          });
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

  return (
    <NotificationScreenView
      tab={tab}
      onSelectTab={setTab}
      isNotificationOff={isPermissionOn === false}
      onTurnOnNotifications={handleTurnOnNotifications}
      planItems={planItems}
      friendItems={friendItems}
      planFailed={invitations.isError && !invitations.data}
      friendFailed={friendRequests.isError && !friendRequests.data}
      onRetry={() => refetchRef.current()}
      onBack={() => navigation.goBack()}
      onPressItem={openDialog}
      dialogItem={dialogItem}
      isDialogVisible={isDialogVisible}
      onCloseDialog={() => setDialogVisible(false)}
      processing={processing}
      onRespond={accept => {
        if (dialogItem) void respond(dialogItem, accept);
      }}
    />
  );
}
